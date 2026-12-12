import { afterEach, describe, expect, it, vi } from "vitest"
import { formatCell } from "@/lib/db/db-types"

describe("formatCell", () => {
  it("maps null and undefined to null (SQL NULL)", () => {
    expect(formatCell(null)).toBeNull()
    expect(formatCell(undefined)).toBeNull()
  })

  it("serializes Date as ISO-8601", () => {
    expect(formatCell(new Date("2026-01-02T03:04:05.678Z"))).toBe(
      "2026-01-02T03:04:05.678Z"
    )
  })

  it("serializes Buffer as 0x-prefixed hex", () => {
    expect(formatCell(Buffer.from([0xde, 0xad, 0xbe, 0xef]))).toBe("0xdeadbeef")
  })

  it("JSON-encodes plain objects and arrays", () => {
    expect(formatCell({ a: 1 })).toBe('{"a":1}')
    expect(formatCell([1, "x"])).toBe('[1,"x"]')
  })

  it("passes big-number strings through untouched", () => {
    expect(formatCell("9223372036854775807")).toBe("9223372036854775807")
  })

  it("stringifies numbers, booleans and bigint", () => {
    expect(formatCell(42)).toBe("42")
    expect(formatCell(0)).toBe("0")
    expect(formatCell(false)).toBe("false")
    expect(formatCell(BigInt("9007199254740993"))).toBe("9007199254740993")
  })
})

describe("assertParams()", () => {
  it("throws on undefined, naming its position", async () => {
    const { assertParams } = await import("@/lib/db/db-types")
    expect(() => assertParams([1, undefined])).toThrow(
      /parameter 1 is undefined/
    )
  })

  it("accepts null, falsy values and no params", async () => {
    const { assertParams } = await import("@/lib/db/db-types")
    expect(() => assertParams([null, 0, "", false])).not.toThrow()
    expect(() => assertParams()).not.toThrow()
  })
})

describe("dateOnly()", () => {
  it("takes the UTC day, never the machine's", async () => {
    const { dateOnly } = await import("@/lib/db/db-types")
    // What mssql returns for DATE '2026-11-01' (useUTC): UTC midnight. In
    // America/Guatemala that's still Oct 31 locally.
    expect(dateOnly(new Date("2026-11-01T00:00:00Z"))).toBe("2026-11-01")
  })
})

describe("envInt()", () => {
  it("uses the default for a missing or empty value, and coerces strings", async () => {
    const { envInt } = await import("@/lib/db/db-types")
    const s = envInt(1433)
    expect(s.parse(undefined)).toBe(1433)
    expect(s.parse("")).toBe(1433)
    expect(s.parse("  ")).toBe(1433)
    expect(s.parse("1434")).toBe(1434)
    expect(s.safeParse("abc").success).toBe(false)
    expect(s.safeParse("0").success).toBe(false)
  })
})

describe("warnIfPlaintext()", () => {
  it("warns for a remote host without TLS only", async () => {
    const { warnIfPlaintext } = await import("@/lib/db/db-types")
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    warnIfPlaintext("x", "db.internal", false, "hint")
    warnIfPlaintext("x", "db.internal", true, "hint")
    warnIfPlaintext("x", "localhost", false, "hint")
    warnIfPlaintext("x", "::1", false, "hint")
    warnIfPlaintext("x", undefined, false, "hint")
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe("logIfSlow()", () => {
  it("logs past the limit, truncates the SQL, and can be turned off", async () => {
    const { logIfSlow } = await import("@/lib/db/db-types")
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const long = `SELECT ${"x, ".repeat(100)}1`
    vi.stubEnv("DB_SLOW_QUERY_MS", "10")
    logIfSlow("x", long, Date.now() - 50)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toMatch(
      /slow query \(\d+ ms\): SELECT x, .*…$/
    )
    expect(String(warn.mock.calls[0][0]).length).toBeLessThan(170)

    logIfSlow("x", "SELECT 1", Date.now() - 5) // under the limit
    vi.stubEnv("DB_SLOW_QUERY_MS", "0")
    logIfSlow("x", "SELECT 1", Date.now() - 60_000) // off
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe("logIfSlow() with a note", () => {
  it("says what the duration includes", async () => {
    const { logIfSlow } = await import("@/lib/db/db-types")
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.stubEnv("DB_SLOW_QUERY_MS", "10")
    logIfSlow("mssql", "SELECT 1", Date.now() - 50, "including any wait")
    expect(warn.mock.calls[0][0]).toMatch(
      /slow query \(\d+ ms, including any wait\): SELECT 1$/
    )
  })
})

describe("closeOnShutdown()", () => {
  async function setup(busy: { value: boolean }) {
    const { closeOnShutdown, SHUTDOWN_QUIET_MS } =
      await import("@/lib/db/db-types")
    const handlers: Record<string, () => void> = {}
    vi.spyOn(process, "on").mockImplementation(((
      event: string,
      fn: () => void
    ) => {
      handlers[event] = fn
      return process
    }) as unknown as typeof process.on)
    vi.spyOn(console, "log").mockImplementation(() => {})
    const close = vi.fn().mockResolvedValue(undefined)
    closeOnShutdown("x", { isBusy: () => busy.value, close })
    return { handlers, close, quiet: SHUTDOWN_QUIET_MS }
  }

  afterEach(() => {
    vi.useRealTimers()
  })

  it("waits while the pool is busy, then closes once it stays idle", async () => {
    vi.useFakeTimers()
    const busy = { value: true }
    const { handlers, close, quiet } = await setup(busy)

    handlers.SIGTERM()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(close).not.toHaveBeenCalled() // a request is still running

    busy.value = false
    await vi.advanceTimersByTimeAsync(quiet - 100)
    expect(close).not.toHaveBeenCalled() // not quiet long enough yet

    busy.value = true // the same request's second query
    await vi.advanceTimersByTimeAsync(200)
    busy.value = false
    await vi.advanceTimersByTimeAsync(quiet + 100)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it("closes once even when both signals arrive", async () => {
    vi.useFakeTimers()
    const { handlers, close, quiet } = await setup({ value: false })
    handlers.SIGTERM()
    handlers.SIGINT()
    await vi.advanceTimersByTimeAsync(quiet + 100)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it("gives up waiting after the maximum, so a stuck query can't hold the process", async () => {
    vi.useFakeTimers()
    const { SHUTDOWN_MAX_WAIT_MS } = await import("@/lib/db/db-types")
    const { handlers, close } = await setup({ value: true })
    handlers.SIGTERM()
    await vi.advanceTimersByTimeAsync(SHUTDOWN_MAX_WAIT_MS + 100)
    expect(close).toHaveBeenCalledTimes(1)
  })
})
