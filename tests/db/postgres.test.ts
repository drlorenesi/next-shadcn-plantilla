import { beforeEach, describe, expect, it, vi } from "vitest"
import { captureSignalHandlers, deferred, setEnv } from "./_helpers.ts"
import { DB_APP_NAME } from "@/lib/db/db-types"

// ── Driver mock: capture the options passed to new pg.Pool ──────────────────
const mocks = vi.hoisted(() => ({
  ctor: vi.fn(),
  on: vi.fn(),
  connect: vi.fn(),
}))

vi.mock("pg", async (importOriginal) => ({
  types: (await importOriginal<typeof import("pg")>()).types,
  Pool: class {
    on = mocks.on
    connect = mocks.connect
    end = vi.fn()
    constructor(opts: unknown) {
      mocks.ctor(opts)
    }
  },
}))

const KEYS = [
  "DATABASE_URL",
  "POSTGRES_SSL",
  "POSTGRES_SSL_CA",
  "POSTGRES_SSL_INSECURE",
  "POSTGRES_POOL_MAX",
  "POSTGRES_QUERY_TIMEOUT_MS",
  "DB_SLOW_QUERY_MS",
] as const
const VALID = {
  DATABASE_URL: "postgresql://u:p@ep-x.neon.tech/auth?sslmode=verify-full",
}

async function load(
  env: Record<string, string | undefined> = VALID,
  nodeEnv = "production"
) {
  setEnv(KEYS, env)
  vi.stubEnv("NODE_ENV", nodeEnv)
  vi.resetModules()
  return import("@/lib/db/postgres")
}

const lastOptions = () => mocks.ctor.mock.lastCall?.[0]

beforeEach(() => {
  mocks.ctor.mockClear()
  mocks.on.mockClear()
  mocks.connect.mockReset()
  globalThis.__pgPool = undefined
  captureSignalHandlers()
})

describe("env validation", () => {
  it("throws naming DATABASE_URL when it is missing", async () => {
    const db = await load({})
    expect(() => db.getPool()).toThrow(/DATABASE_URL/)
    expect(mocks.ctor).not.toHaveBeenCalled()
  })

  it("rejects an invalid POSTGRES_SSL_INSECURE value", async () => {
    const db = await load({ ...VALID, POSTGRES_SSL_INSECURE: "yes" })
    expect(() => db.getPool()).toThrow(/POSTGRES_SSL_INSECURE/)
  })
})

describe("TLS options", () => {
  it("uses the CA bundle when POSTGRES_SSL_CA is set", async () => {
    ;(await load({ ...VALID, POSTGRES_SSL_CA: "PEM" })).getPool()
    expect(lastOptions().ssl).toEqual({ ca: "PEM" })
  })

  it("disables verification and warns when POSTGRES_SSL_INSECURE=true", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load({ ...VALID, POSTGRES_SSL_INSECURE: "true" })).getPool()
    expect(lastOptions().ssl).toEqual({ rejectUnauthorized: false })
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/POSTGRES_SSL_INSECURE/)
    )
  })

  it("leaves ssl undefined (sslmode in the URL decides) when neither is set", async () => {
    ;(await load()).getPool()
    expect(lastOptions().ssl).toBeUndefined()
  })
})

describe("pool options", () => {
  it("sets server-side timeouts and application_name", async () => {
    ;(await load()).getPool()
    expect(lastOptions()).toMatchObject({
      connectionString: VALID.DATABASE_URL,
      statement_timeout: 30_000,
      idle_in_transaction_session_timeout: 60_000,
      application_name: `${DB_APP_NAME}-production`,
    })
  })

  it("sizes the pool 3 in development, 10 in production", async () => {
    ;(await load(VALID, "development")).getPool()
    expect(lastOptions().max).toBe(3)
    globalThis.__pgPool = undefined
    ;(await load(VALID, "production")).getPool()
    expect(lastOptions().max).toBe(10)
  })

  it("re-applies the timeouts with SET on every new client (Neon drops startup params)", async () => {
    ;(await load()).getPool()
    const onConnect = mocks.on.mock.calls.find((c) => c[0] === "connect")?.[1]
    expect(onConnect).toBeTypeOf("function")

    const client = { on: vi.fn(), query: vi.fn().mockResolvedValue(undefined) }
    onConnect(client)
    expect(client.query).toHaveBeenCalledWith(
      expect.stringMatching(
        /SET statement_timeout = 30000.*idle_in_transaction_session_timeout = 60000/
      )
    )
  })

  it("keeps an error listener on every client, so one the server cuts while checked out can't crash the process", async () => {
    ;(await load()).getPool()
    const onConnect = mocks.on.mock.calls.find((c) => c[0] === "connect")?.[1]
    const client = { on: vi.fn(), query: vi.fn().mockResolvedValue(undefined) }
    onConnect(client)
    expect(client.on).toHaveBeenCalledWith("error", expect.any(Function))
  })

  it("attaches an idle-client error listener", async () => {
    ;(await load()).getPool()
    expect(mocks.on).toHaveBeenCalledWith("error", expect.any(Function))
  })
})

describe("pool lifecycle", () => {
  it("is a singleton in production", async () => {
    const db = await load()
    expect(db.getPool()).toBe(db.getPool())
    expect(mocks.ctor).toHaveBeenCalledTimes(1)
  })

  it("reuses globalThis.__pgPool in every environment", async () => {
    const stub = { stub: true } as unknown as NonNullable<
      typeof globalThis.__pgPool
    >
    globalThis.__pgPool = stub
    const db = await load()
    expect(db.getPool()).toBe(stub)
    expect(mocks.ctor).not.toHaveBeenCalled()
  })
})

describe("getConnection(timeoutMs)", () => {
  it("rejects with a timeout error and releases the late client", async () => {
    const pending = deferred<{ release: () => void }>()
    mocks.connect.mockReturnValue(pending.promise)
    const db = await load()

    await expect(db.getConnection(20)).rejects.toThrow(
      "Timed out acquiring DB connection after 20ms"
    )

    const late = { release: vi.fn() }
    pending.resolve(late)
    await vi.waitFor(() => expect(late.release).toHaveBeenCalledTimes(1))
  })
})

describe("runQuery", () => {
  function clientReturning(result: unknown) {
    const client = {
      query: vi.fn().mockResolvedValue(result),
      release: vi.fn(),
    }
    mocks.connect.mockResolvedValue(client)
    return client
  }

  it("normalizes a row result and releases the client", async () => {
    const client = clientReturning({
      fields: [{ name: "id" }, { name: "creado" }],
      rows: [
        { id: "9223372036854775807", creado: new Date("2026-01-01T00:00:00Z") },
      ],
      rowCount: 1,
    })
    const db = await load()

    const r = await db.runQuery("SELECT $1::int", [1])
    expect(r).toMatchObject({
      kind: "rows",
      columns: ["id", "creado"],
      rows: [["9223372036854775807", "2026-01-01T00:00:00.000Z"]],
      rowCount: 1,
    })
    expect(client.release).toHaveBeenCalledTimes(1)
  })

  it("normalizes a write result (rowCount → affectedRows, insertId '0')", async () => {
    clientReturning({ fields: [], rows: [], rowCount: 3 })
    const db = await load()
    expect(await db.runQuery("DELETE FROM t")).toMatchObject({
      kind: "ok",
      affectedRows: 3,
      insertId: "0",
    })
  })
})

describe("query<T>()", () => {
  it("returns the rows as objects and releases the client", async () => {
    const rows = [{ code: "LAP-1001", total: "12" }]
    const client = {
      query: vi.fn().mockResolvedValue({ fields: [], rows, rowCount: 1 }),
      release: vi.fn(),
    }
    mocks.connect.mockResolvedValue(client)
    const db = await load()

    expect(await db.query("SELECT $1 AS code", ["LAP-1001"])).toBe(rows)
    expect(client.query).toHaveBeenCalledWith("SELECT $1 AS code", ["LAP-1001"])
    expect(client.release).toHaveBeenCalledTimes(1)
  })

  it("releases the client when the query throws", async () => {
    const client = {
      query: vi.fn().mockRejectedValue(new Error("boom")),
      release: vi.fn(),
    }
    mocks.connect.mockResolvedValue(client)
    const db = await load()

    await expect(db.query("SELECT 1")).rejects.toThrow("boom")
    expect(client.release).toHaveBeenCalledTimes(1)
  })
})

describe("TLS and the URL", () => {
  const PLAIN = "postgresql://u:p@db.internal:5432/app"

  it("POSTGRES_SSL=true verifies against the system CAs", async () => {
    ;(await load({ DATABASE_URL: PLAIN, POSTGRES_SSL: "true" })).getPool()
    expect(lastOptions().ssl).toEqual({})
  })

  it("strips the URL's ssl parameters when POSTGRES_SSL_* is set, so pg can't override it", async () => {
    ;(
      await load({
        DATABASE_URL: `${PLAIN}?sslmode=require&sslrootcert=/x.pem&connect_timeout=5`,
        POSTGRES_SSL_CA: "PEM",
      })
    ).getPool()
    const url = new URL(lastOptions().connectionString)
    expect(url.searchParams.has("sslmode")).toBe(false)
    expect(url.searchParams.has("sslrootcert")).toBe(false)
    expect(url.searchParams.get("connect_timeout")).toBe("5")
    expect(lastOptions().ssl).toEqual({ ca: "PEM" })
  })

  it("keeps the URL untouched when no POSTGRES_SSL_* is set", async () => {
    ;(await load()).getPool()
    expect(lastOptions().connectionString).toBe(VALID.DATABASE_URL)
    expect(lastOptions()).not.toHaveProperty("ssl")
  })

  it("warns when a remote host would be reached without TLS", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load({ DATABASE_URL: PLAIN })).getPool()
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/db\.internal WITHOUT TLS/)
    )
  })

  it("doesn't warn for sslmode in the URL or for localhost", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    ;(await load()).getPool()
    globalThis.__pgPool = undefined
    ;(await load({ DATABASE_URL: "postgresql://u:p@localhost/app" })).getPool()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe("env options", () => {
  it("takes the pool size and query timeout from the environment", async () => {
    ;(
      await load({
        ...VALID,
        POSTGRES_POOL_MAX: "4",
        POSTGRES_QUERY_TIMEOUT_MS: "90000",
      })
    ).getPool()
    expect(lastOptions()).toMatchObject({
      max: 4,
      statement_timeout: 90_000,
      idle_in_transaction_session_timeout: 90_000,
    })
  })

  it("treats an empty variable as unset", async () => {
    ;(await load({ ...VALID, POSTGRES_POOL_MAX: "" })).getPool()
    expect(lastOptions().max).toBe(10)
  })
})

describe("date parsing", () => {
  async function parser(oid: number) {
    ;(await load()).getPool()
    return lastOptions().types.getTypeParser(oid, "text")
  }

  it("keeps date as the YYYY-MM-DD string", async () => {
    expect((await parser(1082))("2026-11-01")).toBe("2026-11-01")
  })

  it("reads timestamp without time zone as UTC, whatever the machine's zone", async () => {
    const d = (await parser(1114))("2026-11-01 08:30:00")
    expect(d.toISOString()).toBe("2026-11-01T08:30:00.000Z")
  })

  it("leaves other types to pg (int8 stays a string)", async () => {
    expect((await parser(20))("9223372036854775807")).toBe(
      "9223372036854775807"
    )
  })
})

function client(result: unknown = { fields: [], rows: [], rowCount: 0 }) {
  const c = { query: vi.fn().mockResolvedValue(result), release: vi.fn() }
  mocks.connect.mockResolvedValue(c)
  return c
}

describe("parameters", () => {
  it("refuses an undefined parameter before anything reaches the server", async () => {
    const c = client()
    const db = await load()
    await expect(db.query("SELECT $1", [undefined])).rejects.toThrow(
      /parameter 0 is undefined/
    )
    expect(c.query).not.toHaveBeenCalled()
    expect(c.release).toHaveBeenCalledTimes(1)
  })

  it("accepts null", async () => {
    const c = client()
    await (await load()).query("SELECT $1", [null])
    expect(c.query).toHaveBeenCalledWith("SELECT $1", [null])
  })

  it("sends a Date as its UTC ISO string, whatever the machine's zone", async () => {
    vi.stubEnv("TZ", "America/Guatemala")
    const c = client()
    const at = new Date("2026-11-01T15:45:30.120Z")
    await (await load()).query("SELECT $1, $2", [at, [at]])
    expect(c.query).toHaveBeenCalledWith("SELECT $1, $2", [
      "2026-11-01T15:45:30.120Z",
      ["2026-11-01T15:45:30.120Z"],
    ])
  })
})

describe("execute()", () => {
  it("returns rowCount as affectedRows", async () => {
    client({ fields: [], rows: [], rowCount: 2 })
    expect(await (await load()).execute("UPDATE t SET x = 1")).toEqual({
      affectedRows: 2,
    })
  })
})

describe("transaction()", () => {
  it("commits when the callback returns", async () => {
    const c = client({ fields: [], rows: [{ n: 1 }], rowCount: 1 })
    const db = await load()
    const out = await db.transaction(async (tx) => {
      await tx.execute("UPDATE t SET x = $1", [1])
      return tx.query("SELECT 1 AS n")
    })
    expect(out).toEqual([{ n: 1 }])
    expect(c.query.mock.calls.map((x) => x[0])).toEqual([
      "BEGIN",
      "UPDATE t SET x = $1",
      "SELECT 1 AS n",
      "COMMIT",
    ])
    expect(c.release).toHaveBeenCalledWith(undefined)
  })

  it("rolls back and rethrows when the callback throws", async () => {
    const c = client()
    const db = await load()
    await expect(
      db.transaction(async () => {
        throw new Error("nope")
      })
    ).rejects.toThrow("nope")
    expect(c.query.mock.calls.map((x) => x[0])).toEqual(["BEGIN", "ROLLBACK"])
    expect(c.release).toHaveBeenCalledWith(undefined)
  })

  it("destroys the client when the rollback itself fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const c = client()
    const broken = new Error("connection lost")
    c.query.mockImplementation(async (sql: string) => {
      if (sql === "ROLLBACK") throw broken
      return { fields: [], rows: [], rowCount: 0 }
    })
    const db = await load()
    await expect(
      db.transaction(async () => {
        throw new Error("nope")
      })
    ).rejects.toThrow("nope")
    expect(c.release).toHaveBeenCalledWith(broken)
  })
})

describe("dbErrorKind()", () => {
  it.each([
    [{ code: "23505" }, "unique"],
    [{ code: "23503" }, "foreign-key"],
    [{ code: "57014" }, "timeout"],
    [new Error("Timed out acquiring DB connection after 12000ms"), "timeout"],
    // pg-pool's own wait for a free client, when every one is busy
    [new Error("timeout exceeded when trying to connect"), "timeout"],
    [{ code: "08006" }, "connection"],
    [{ code: "57P01" }, "connection"],
    [{ code: "ECONNREFUSED" }, "connection"],
    [new Error("Connection terminated unexpectedly"), "connection"],
    [{ code: "42601" }, null],
    [new Error("other"), null],
    ["text", null],
  ])("%o → %s", async (err, kind) => {
    expect((await load()).dbErrorKind(err)).toBe(kind)
  })
})

describe("slow-query log", () => {
  it("logs the duration and the SQL, never the parameters", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const c = client()
    c.query.mockImplementation(
      () =>
        new Promise((r) =>
          setTimeout(() => r({ fields: [], rows: [], rowCount: 0 }), 15)
        )
    )
    const db = await load({ ...VALID, DB_SLOW_QUERY_MS: "5" })
    await db.query("SELECT secret FROM t WHERE email = $1", ["ana@example.com"])
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/slow query \(\d+ ms\): SELECT secret FROM t/)
    )
    expect(warn.mock.calls.flat().join(" ")).not.toContain("ana@example.com")
  })
})
