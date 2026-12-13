import { beforeEach, describe, expect, it, vi } from "vitest"
import { captureSignalHandlers, deferred, setEnv } from "./_helpers.ts"
import { DB_APP_NAME } from "@/lib/db/db-types"

// ── Driver mock: capture the options passed to mysql.createPool ─────────────
const mocks = vi.hoisted(() => ({
  createPool: vi.fn(),
  getConnection: vi.fn(),
  on: vi.fn(),
}))

vi.mock("mysql2/promise", () => {
  const createPool = (opts: unknown) => {
    mocks.createPool(opts)
    return { on: mocks.on, end: vi.fn(), getConnection: mocks.getConnection }
  }
  return { default: { createPool, escapeId: (s: string) => `\`${s}\`` } }
})

const KEYS = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_DATABASE",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
  "MYSQL_SSL",
  "MYSQL_SSL_CA",
  "MYSQL_SSL_INSECURE",
  "MYSQL_POOL_MAX",
  "MYSQL_QUERY_TIMEOUT_MS",
  "DB_SLOW_QUERY_MS",
] as const

const VALID = {
  MYSQL_HOST: "db.local",
  MYSQL_DATABASE: "ventas",
  MYSQL_USER: "app",
  MYSQL_PASSWORD: "secret",
}

/** Import a fresh copy of the module (isDev and the singleton are module-level). */
async function load(
  env: Record<string, string | undefined> = VALID,
  nodeEnv = "production"
) {
  setEnv(KEYS, env)
  vi.stubEnv("NODE_ENV", nodeEnv)
  vi.resetModules()
  return import("@/lib/db/mysql")
}

/** Options passed to createPool on the most recent call. */
const lastOptions = () => mocks.createPool.mock.lastCall?.[0]

beforeEach(() => {
  mocks.createPool.mockClear()
  mocks.on.mockClear()
  mocks.getConnection.mockReset()
  globalThis.__dbPool = undefined
  captureSignalHandlers()
})

describe("env validation", () => {
  it.each(["MYSQL_HOST", "MYSQL_DATABASE", "MYSQL_USER", "MYSQL_PASSWORD"])(
    "throws naming %s when it is missing",
    async (key) => {
      const db = await load({ ...VALID, [key]: undefined })
      expect(() => db.getPool()).toThrow(new RegExp(key))
      expect(mocks.createPool).not.toHaveBeenCalled()
    }
  )

  it("defaults MYSQL_PORT to 3306 and coerces a string port", async () => {
    ;(await load()).getPool()
    expect(lastOptions().port).toBe(3306)
    globalThis.__dbPool = undefined
    ;(await load({ ...VALID, MYSQL_PORT: "3307" })).getPool()
    expect(lastOptions().port).toBe(3307)
  })

  it("rejects a non-numeric MYSQL_PORT", async () => {
    const db = await load({ ...VALID, MYSQL_PORT: "abc" })
    expect(() => db.getPool()).toThrow(/MYSQL_PORT/)
  })
})

describe("TLS options", () => {
  it("uses the CA bundle when MYSQL_SSL_CA is set (wins over INSECURE)", async () => {
    ;(
      await load({ ...VALID, MYSQL_SSL_CA: "PEM", MYSQL_SSL_INSECURE: "true" })
    ).getPool()
    expect(lastOptions().ssl).toEqual({ ca: "PEM" })
  })

  it("disables verification and warns when MYSQL_SSL_INSECURE=true", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load({ ...VALID, MYSQL_SSL_INSECURE: "true" })).getPool()
    expect(lastOptions().ssl).toEqual({ rejectUnauthorized: false })
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/MYSQL_SSL_INSECURE/)
    )
  })

  it("leaves ssl undefined when neither is set", async () => {
    ;(await load()).getPool()
    expect(lastOptions().ssl).toBeUndefined()
  })
})

describe("pool options", () => {
  it("keeps BIGINT/DECIMAL precision, UTC timezone and identifies the app", async () => {
    ;(await load()).getPool()
    expect(lastOptions()).toMatchObject({
      supportBigNumbers: true,
      bigNumberStrings: true,
      timezone: "Z",
      connectAttributes: { program_name: `${DB_APP_NAME}-production` },
    })
  })

  it("sizes the pool 3 in development, 10 in production", async () => {
    ;(await load(VALID, "development")).getPool()
    expect(lastOptions().connectionLimit).toBe(3)
    globalThis.__dbPool = undefined
    ;(await load(VALID, "production")).getPool()
    expect(lastOptions().connectionLimit).toBe(10)
  })

  it("queues a burst instead of refusing it (no queueLimit)", async () => {
    ;(await load()).getPool()
    expect(lastOptions()).toMatchObject({
      waitForConnections: true,
      queueLimit: 0,
    })
  })
})

describe("server-cut connections", () => {
  it("keeps an error listener on every connection, so a cut one can't crash the process", async () => {
    ;(await load()).getPool()
    const onConnection = mocks.on.mock.calls.find(
      (c) => c[0] === "connection"
    )?.[1]
    expect(onConnection).toBeTypeOf("function")

    const conn = {
      on: vi.fn(),
      promise: () => ({ query: vi.fn().mockResolvedValue(undefined) }),
    }
    onConnection(conn)
    expect(conn.on).toHaveBeenCalledWith("error", expect.any(Function))
  })

  it("sets every new session's clock to UTC and its SELECT time limit", async () => {
    ;(await load()).getPool()
    const onConnection = mocks.on.mock.calls.find(
      (c) => c[0] === "connection"
    )?.[1]
    const query = vi.fn().mockResolvedValue(undefined)
    onConnection({ on: vi.fn(), promise: () => ({ query }) })
    expect(query).toHaveBeenCalledWith("SET SESSION time_zone = '+00:00'")
    expect(query).toHaveBeenCalledWith("SET SESSION MAX_EXECUTION_TIME = 30000")
  })
})

describe("pool lifecycle", () => {
  it("is a singleton in production", async () => {
    const db = await load()
    expect(db.getPool()).toBe(db.getPool())
    expect(mocks.createPool).toHaveBeenCalledTimes(1)
  })

  it("reuses globalThis.__dbPool in every environment", async () => {
    const stub = { stub: true } as unknown as NonNullable<
      typeof globalThis.__dbPool
    >
    globalThis.__dbPool = stub
    const db = await load()
    expect(db.getPool()).toBe(stub)
    expect(mocks.createPool).not.toHaveBeenCalled()
  })

  it("registers SIGINT and SIGTERM shutdown handlers", async () => {
    ;(await load()).getPool()
    const events = vi.mocked(process.on).mock.calls.map((c) => c[0])
    expect(events).toEqual(expect.arrayContaining(["SIGINT", "SIGTERM"]))
  })
})

describe("getConnection(timeoutMs)", () => {
  it("rejects with a timeout error and releases the late connection", async () => {
    const pending = deferred<{ release: () => void }>()
    mocks.getConnection.mockReturnValue(pending.promise)
    const db = await load()

    await expect(db.getConnection(20)).rejects.toThrow(
      "Timed out acquiring DB connection after 20ms"
    )

    const late = { release: vi.fn() }
    pending.resolve(late)
    await vi.waitFor(() => expect(late.release).toHaveBeenCalledTimes(1))
  })

  it("waits 12 s by default, longer than connectTimeout (10 s)", async () => {
    vi.useFakeTimers()
    try {
      mocks.getConnection.mockReturnValue(new Promise(() => {}))
      const db = await load()
      const outcome = db.getConnection().catch((err: Error) => err.message)
      await vi.advanceTimersByTimeAsync(11_999)
      await vi.advanceTimersByTimeAsync(1)
      expect(await outcome).toBe(
        "Timed out acquiring DB connection after 12000ms"
      )
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("runQuery", () => {
  function connReturning(result: unknown) {
    const conn = { query: vi.fn().mockResolvedValue(result), release: vi.fn() }
    mocks.getConnection.mockResolvedValue(conn)
    return conn
  }

  it("normalizes a row result and releases the connection", async () => {
    const conn = connReturning([
      [{ a: 1, b: null }],
      [{ name: "a" }, { name: "b" }],
    ])
    const db = await load()

    const r = await db.runQuery("SELECT ? AS a", [1])
    expect(r).toMatchObject({
      kind: "rows",
      columns: ["a", "b"],
      rows: [["1", null]],
      rowCount: 1,
    })
    expect(conn.query).toHaveBeenCalledWith("SELECT ? AS a", [1])
    expect(conn.release).toHaveBeenCalledTimes(1)
  })

  it("normalizes a write result (affectedRows, insertId as string)", async () => {
    connReturning([{ affectedRows: 2, insertId: 99 }, undefined])
    const db = await load()
    expect(await db.runQuery("UPDATE t SET x = 1")).toMatchObject({
      kind: "ok",
      affectedRows: 2,
      insertId: "99",
    })
  })

  it("releases the connection when the query throws", async () => {
    const conn = {
      query: vi.fn().mockRejectedValue(new Error("boom")),
      release: vi.fn(),
    }
    mocks.getConnection.mockResolvedValue(conn)
    const db = await load()
    await expect(db.runQuery("SELECT 1")).rejects.toThrow("boom")
    expect(conn.release).toHaveBeenCalledTimes(1)
  })
})

describe("query<T>()", () => {
  it("returns the rows as objects and releases the connection", async () => {
    const rows = [{ code: "LAP-1001", price: "4599.00" }]
    const conn = {
      query: vi.fn().mockResolvedValue([rows, []]),
      release: vi.fn(),
    }
    mocks.getConnection.mockResolvedValue(conn)
    const db = await load()

    expect(await db.query("SELECT ? AS code", ["LAP-1001"])).toBe(rows)
    expect(conn.query).toHaveBeenCalledWith("SELECT ? AS code", ["LAP-1001"])
    expect(conn.release).toHaveBeenCalledTimes(1)
  })

  it("refuses a statement that returns no rows, and still releases", async () => {
    const conn = {
      query: vi.fn().mockResolvedValue([{ affectedRows: 1 }, undefined]),
      release: vi.fn(),
    }
    mocks.getConnection.mockResolvedValue(conn)
    const db = await load()

    await expect(db.query("UPDATE t SET x = 1")).rejects.toThrow(/use execute/)
    expect(conn.release).toHaveBeenCalledTimes(1)
  })
})

describe("TLS and plaintext", () => {
  it("MYSQL_SSL=true verifies against the system CAs", async () => {
    ;(await load({ ...VALID, MYSQL_SSL: "true" })).getPool()
    expect(lastOptions().ssl).toEqual({})
  })

  it("warns when a remote host would be reached without TLS", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load()).getPool()
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/db\.local WITHOUT TLS/)
    )
  })

  it("doesn't warn for localhost or with TLS on", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load({ ...VALID, MYSQL_HOST: "127.0.0.1" })).getPool()
    globalThis.__dbPool = undefined
    ;(await load({ ...VALID, MYSQL_SSL: "true" })).getPool()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe("safety options", () => {
  it("returns DATE as a string and never expands object parameters", async () => {
    ;(await load()).getPool()
    expect(lastOptions()).toMatchObject({
      dateStrings: ["DATE"],
      stringifyObjects: true,
      timezone: "Z",
    })
  })

  it("takes the pool size from the environment; empty means the default", async () => {
    ;(await load({ ...VALID, MYSQL_POOL_MAX: "4" })).getPool()
    expect(lastOptions().connectionLimit).toBe(4)
    globalThis.__dbPool = undefined
    ;(await load({ ...VALID, MYSQL_PORT: "" })).getPool()
    expect(lastOptions().port).toBe(3306)
  })
})

function connection(result: unknown = []) {
  const c = {
    query: vi.fn().mockResolvedValue([result, []]),
    release: vi.fn(),
    destroy: vi.fn(),
    beginTransaction: vi.fn().mockResolvedValue(undefined),
    commit: vi.fn().mockResolvedValue(undefined),
    rollback: vi.fn().mockResolvedValue(undefined),
    ping: vi.fn().mockResolvedValue(undefined),
  }
  mocks.getConnection.mockResolvedValue(c)
  return c
}

describe("parameters", () => {
  it("refuses an undefined parameter before anything reaches the server", async () => {
    const c = connection()
    const db = await load()
    await expect(db.query("SELECT ?", [undefined])).rejects.toThrow(
      /parameter 0 is undefined/
    )
    expect(c.query).not.toHaveBeenCalled()
    expect(c.release).toHaveBeenCalledTimes(1)
  })
})

describe("execute()", () => {
  it("returns affectedRows and the new AUTO_INCREMENT id as a string", async () => {
    connection({ affectedRows: 1, insertId: 42 })
    expect(
      await (await load()).execute("INSERT INTO t VALUES (?)", [1])
    ).toEqual({ affectedRows: 1, insertId: "42" })
  })

  it("omits insertId when there is none", async () => {
    connection({ affectedRows: 0, insertId: 0 })
    expect(await (await load()).execute("UPDATE t SET x = 1")).toEqual({
      affectedRows: 0,
    })
  })

  it("refuses a statement that returns rows", async () => {
    connection([{ a: 1 }])
    await expect((await load()).execute("SELECT 1")).rejects.toThrow(
      /use query/
    )
  })
})

describe("transaction()", () => {
  it("commits when the callback returns, and releases", async () => {
    const c = connection({ affectedRows: 1, insertId: 0 })
    const db = await load()
    await db.transaction((tx) => tx.execute("UPDATE t SET x = 1"))
    expect(c.beginTransaction).toHaveBeenCalled()
    expect(c.commit).toHaveBeenCalled()
    expect(c.rollback).not.toHaveBeenCalled()
    expect(c.release).toHaveBeenCalledTimes(1)
  })

  it("rolls back and rethrows when the callback throws", async () => {
    const c = connection()
    const db = await load()
    await expect(
      db.transaction(async () => {
        throw new Error("nope")
      })
    ).rejects.toThrow("nope")
    expect(c.rollback).toHaveBeenCalled()
    expect(c.commit).not.toHaveBeenCalled()
    expect(c.release).toHaveBeenCalledTimes(1)
  })

  it("destroys the connection when the rollback itself fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const c = connection()
    c.rollback.mockRejectedValue(new Error("lost"))
    const db = await load()
    await expect(
      db.transaction(async () => {
        throw new Error("nope")
      })
    ).rejects.toThrow("nope")
    expect(c.destroy).toHaveBeenCalled()
    expect(c.release).not.toHaveBeenCalled()
  })
})

describe("ping()", () => {
  it("pings and releases", async () => {
    const c = connection()
    await (await load()).ping()
    expect(c.ping).toHaveBeenCalled()
    expect(c.release).toHaveBeenCalledTimes(1)
  })
})

describe("dbErrorKind()", () => {
  it.each([
    [{ errno: 1062, code: "ER_DUP_ENTRY" }, "unique"],
    [{ errno: 1451 }, "foreign-key"],
    [{ errno: 1452 }, "foreign-key"],
    [{ errno: 3024 }, "timeout"],
    [new Error("Timed out acquiring DB connection after 5000ms"), "timeout"],
    [{ code: "PROTOCOL_CONNECTION_LOST" }, "connection"],
    [{ code: "ECONNREFUSED" }, "connection"],
    [{ errno: 1064 }, null],
    [null, null],
  ])("%o → %s", async (err, kind) => {
    expect((await load()).dbErrorKind(err)).toBe(kind)
  })
})
