import { beforeEach, describe, expect, it, vi, type Mock } from "vitest"
import { captureSignalHandlers, setEnv } from "./_helpers.ts"
import { DB_APP_NAME } from "@/lib/db/db-types"

// ── Driver mock: capture the config passed to new ConnectionPool ────────────
const mocks = vi.hoisted(() => ({
  ctor: vi.fn(),
  connect: vi.fn(),
  request: vi.fn(),
  txRequest: vi.fn(),
  tx: {
    begin: vi.fn(),
    commit: vi.fn(),
    rollback: vi.fn(),
    on: vi.fn(),
  },
}))

// lib/db/mssql.ts uses the default import (mssql has no named ESM exports).
vi.mock("mssql", () => ({
  default: {
    ConnectionPool: class {
      on = vi.fn()
      close = vi.fn().mockResolvedValue(undefined)
      request = mocks.request
      constructor(config: unknown) {
        mocks.ctor(config)
      }
      connect() {
        return mocks.connect(this)
      }
    },
    // new Request(transaction): a statement inside a transaction.
    Request: function () {
      return mocks.txRequest()
    },
    Transaction: function () {
      return mocks.tx
    },
  },
}))

const KEYS = [
  "MSSQL_HOST",
  "MSSQL_PORT",
  "MSSQL_DATABASE",
  "MSSQL_USER",
  "MSSQL_PASSWORD",
  "MSSQL_SSL_CA",
  "MSSQL_SSL_INSECURE",
  "MSSQL_INSTANCE",
  "MSSQL_DOMAIN",
  "MSSQL_POOL_MAX",
  "MSSQL_QUERY_TIMEOUT_MS",
] as const

const VALID = {
  MSSQL_HOST: "sql.local",
  MSSQL_DATABASE: "Facturacion",
  MSSQL_USER: "app",
  MSSQL_PASSWORD: "secret",
}

async function load(
  env: Record<string, string | undefined> = VALID,
  nodeEnv = "production"
) {
  setEnv(KEYS, env)
  vi.stubEnv("NODE_ENV", nodeEnv)
  vi.resetModules()
  return import("@/lib/db/mssql")
}

const lastConfig = () => mocks.ctor.mock.lastCall?.[0]

beforeEach(() => {
  mocks.ctor.mockClear()
  mocks.request.mockReset()
  // By default connect() succeeds and resolves to the pool itself (like mssql).
  mocks.connect
    .mockReset()
    .mockImplementation((pool: unknown) => Promise.resolve(pool))
  mocks.txRequest.mockReset()
  mocks.tx.begin.mockReset().mockResolvedValue(undefined)
  mocks.tx.commit.mockReset().mockResolvedValue(undefined)
  mocks.tx.rollback.mockReset().mockResolvedValue(undefined)
  mocks.tx.on.mockReset()
  globalThis.__mssqlConnect = undefined
  captureSignalHandlers()
})

describe("env validation", () => {
  it.each(["MSSQL_HOST", "MSSQL_DATABASE", "MSSQL_USER", "MSSQL_PASSWORD"])(
    "fails naming %s when it is missing",
    async (key) => {
      const db = await load({ ...VALID, [key]: undefined })
      // getPool() throws synchronously here; wrapping in async covers both a
      // sync throw and a rejected promise.
      await expect(async () => db.getPool()).rejects.toThrow(new RegExp(key))
    }
  )

  it("defaults MSSQL_PORT to 1433", async () => {
    await (await load()).getPool()
    expect(lastConfig().port).toBe(1433)
  })
})

describe("TLS options (encryption is always on)", () => {
  it("verifies against the CA bundle when MSSQL_SSL_CA is set", async () => {
    await (await load({ ...VALID, MSSQL_SSL_CA: "PEM" })).getPool()
    expect(lastConfig().options).toMatchObject({
      encrypt: true,
      trustServerCertificate: false,
      cryptoCredentialsDetails: { ca: "PEM" },
    })
  })

  it("trusts any certificate and warns when MSSQL_SSL_INSECURE=true", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    await (await load({ ...VALID, MSSQL_SSL_INSECURE: "true" })).getPool()
    expect(lastConfig().options).toMatchObject({
      encrypt: true,
      trustServerCertificate: true,
    })
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/MSSQL_SSL_INSECURE/)
    )
  })

  it("encrypts and verifies by default", async () => {
    await (await load()).getPool()
    expect(lastConfig().options).toMatchObject({
      encrypt: true,
      trustServerCertificate: false,
    })
  })
})

describe("pool options", () => {
  it("aligns acquire and request timeouts and sets appName", async () => {
    await (await load()).getPool()
    expect(lastConfig()).toMatchObject({
      requestTimeout: 15_000,
      connectionTimeout: 10_000,
      pool: { acquireTimeoutMillis: 15_000, max: 10 },
      options: { appName: `${DB_APP_NAME}-production` },
    })
  })

  it("sizes the pool 3 in development", async () => {
    await (await load(VALID, "development")).getPool()
    expect(lastConfig().pool.max).toBe(3)
  })
})

describe("pool lifecycle", () => {
  it("is a singleton in production", async () => {
    const db = await load()
    expect(await db.getPool()).toBe(await db.getPool())
    expect(mocks.ctor).toHaveBeenCalledTimes(1)
  })

  it("does not cache a failed connect — the next call retries", async () => {
    mocks.connect.mockRejectedValueOnce(new Error("login failed"))
    const db = await load()

    await expect(db.getPool()).rejects.toThrow("login failed")
    await expect(db.getPool()).resolves.toBeDefined()
    expect(mocks.ctor).toHaveBeenCalledTimes(2)
  })
})

describe("runQuery", () => {
  function requestReturning(result: unknown) {
    const request = { input: vi.fn(), query: vi.fn().mockResolvedValue(result) }
    mocks.request.mockReturnValue(request)
    return request
  }

  it("binds positional params as @p0, @p1, …", async () => {
    const request = requestReturning({
      recordset: [{ n: 1 }],
      rowsAffected: [1],
    })
    const db = await load()
    await db.runQuery("SELECT @p0 AS n, @p1 AS s", [1, "dos"])
    expect(request.input).toHaveBeenNthCalledWith(1, "p0", 1)
    expect(request.input).toHaveBeenNthCalledWith(2, "p1", "dos")
  })

  it("normalizes a recordset into rows", async () => {
    requestReturning({
      recordset: [{ id: "9223372036854775807", nombre: null }],
      rowsAffected: [1],
    })
    const db = await load()
    expect(await db.runQuery("SELECT 1")).toMatchObject({
      kind: "rows",
      columns: ["id", "nombre"],
      rows: [["9223372036854775807", null]],
      rowCount: 1,
    })
  })

  it("normalizes a write (no recordset) into ok", async () => {
    requestReturning({ recordset: undefined, rowsAffected: [4] })
    const db = await load()
    expect(await db.runQuery("UPDATE t SET x = 1")).toMatchObject({
      kind: "ok",
      affectedRows: 4,
      insertId: "0",
    })
  })
})

describe("shutdown handlers", () => {
  const signals = () =>
    vi.mocked(process.on).mock.calls.map((c) => c[0] as string)

  it("registers SIGINT and SIGTERM once a pool connects", async () => {
    await (await load()).getPool()
    expect(signals()).toEqual(["SIGTERM", "SIGINT"])
  })

  it("registers none for a failed connect, and closes that pool", async () => {
    mocks.connect.mockRejectedValueOnce(new Error("login failed"))
    const db = await load()

    await expect(db.getPool()).rejects.toThrow("login failed")
    expect(signals()).toEqual([])
    const failed = mocks.connect.mock.calls[0][0] as { close: Mock }
    expect(failed.close).toHaveBeenCalledTimes(1)

    // The retry that succeeds registers exactly one pair.
    await db.getPool()
    expect(signals()).toEqual(["SIGTERM", "SIGINT"])
  })
})

describe("param() and query<T>()", () => {
  function requestReturning(result: unknown) {
    const request = { input: vi.fn(), query: vi.fn().mockResolvedValue(result) }
    mocks.request.mockReturnValue(request)
    return request
  }

  it("binds a typed param with its SQL type, and a bare value without one", async () => {
    const request = requestReturning({ recordset: [], rowsAffected: [0] })
    const db = await load()
    const varchar20 = { type: "VarChar", length: 20 }

    await db.query("SELECT 1 WHERE Codigo = @p0 AND Activo = @p1", [
      db.param(varchar20 as never, "LAP-1001"),
      true,
    ])
    expect(request.input).toHaveBeenNthCalledWith(
      1,
      "p0",
      varchar20,
      "LAP-1001"
    )
    expect(request.input).toHaveBeenNthCalledWith(2, "p1", true)
  })

  it("returns the recordset as typed rows, keeping driver types", async () => {
    const recordset = [{ code: "LAP-1001", unitCost: 3500.5 }]
    requestReturning({ recordset, rowsAffected: [1] })
    const db = await load()

    expect(await db.query("SELECT 1")).toBe(recordset)
  })

  it("returns [] for a statement with no recordset", async () => {
    requestReturning({ recordset: undefined, rowsAffected: [2] })
    const db = await load()

    expect(await db.query("UPDATE t SET x = 1")).toEqual([])
  })
})

describe("on-premises options", () => {
  it("connects to a named instance without a port", async () => {
    await (await load({ ...VALID, MSSQL_INSTANCE: "SQLEXPRESS" })).getPool()
    expect(lastConfig().port).toBeUndefined()
    expect(lastConfig().options.instanceName).toBe("SQLEXPRESS")
  })

  it("passes the Windows domain (NTLM) when MSSQL_DOMAIN is set", async () => {
    await (await load({ ...VALID, MSSQL_DOMAIN: "EMPRESA" })).getPool()
    expect(lastConfig().domain).toBe("EMPRESA")
  })

  it("treats an empty MSSQL_PORT as the default", async () => {
    await (await load({ ...VALID, MSSQL_PORT: "" })).getPool()
    expect(lastConfig().port).toBe(1433)
  })

  it("takes the pool size and query timeout from the environment", async () => {
    await (
      await load({
        ...VALID,
        MSSQL_POOL_MAX: "4",
        MSSQL_QUERY_TIMEOUT_MS: "60000",
      })
    ).getPool()
    expect(lastConfig().pool.max).toBe(4)
    expect(lastConfig().requestTimeout).toBe(60_000)
    expect(lastConfig().pool.acquireTimeoutMillis).toBe(60_000)
  })
})

function request(
  result: unknown = { recordset: undefined, rowsAffected: [0] }
) {
  const r = { input: vi.fn(), query: vi.fn().mockResolvedValue(result) }
  mocks.request.mockReturnValue(r)
  mocks.txRequest.mockReturnValue(r)
  return r
}

describe("parameters", () => {
  it("refuses an undefined parameter, bare or typed, before the query runs", async () => {
    const r = request()
    const db = await load()
    await expect(db.query("SELECT @p0", [undefined])).rejects.toThrow(
      /parameter 0 is undefined/
    )
    await expect(
      db.query("SELECT @p0, @p1", [1, db.param({} as never, undefined)])
    ).rejects.toThrow(/parameter 1 is undefined/)
    expect(r.query).not.toHaveBeenCalled()
  })
})

describe("execute()", () => {
  it("sums rowsAffected across statements", async () => {
    request({ recordset: undefined, rowsAffected: [2, 3] })
    expect(await (await load()).execute("UPDATE a ...; UPDATE b ...")).toEqual({
      affectedRows: 5,
    })
  })
})

describe("transaction()", () => {
  it("runs statements on the transaction and commits", async () => {
    request({ recordset: [{ n: 1 }], rowsAffected: [1] })
    const db = await load()
    const out = await db.transaction(async (tx) => {
      await tx.execute("UPDATE t SET x = @p0", [1])
      return tx.query("SELECT 1 AS n")
    })
    expect(out).toEqual([{ n: 1 }])
    expect(mocks.txRequest).toHaveBeenCalledTimes(2)
    expect(mocks.request).not.toHaveBeenCalled()
    expect(mocks.tx.begin).toHaveBeenCalled()
    expect(mocks.tx.commit).toHaveBeenCalled()
    expect(mocks.tx.rollback).not.toHaveBeenCalled()
  })

  it("rolls back and rethrows when the callback throws", async () => {
    const db = await load()
    await expect(
      db.transaction(async () => {
        throw new Error("nope")
      })
    ).rejects.toThrow("nope")
    expect(mocks.tx.rollback).toHaveBeenCalled()
    expect(mocks.tx.commit).not.toHaveBeenCalled()
  })

  it("skips the rollback when SQL Server already rolled back (deadlock, XACT_ABORT)", async () => {
    const db = await load()
    await expect(
      db.transaction(async () => {
        const onRollback = mocks.tx.on.mock.calls.find(
          (c) => c[0] === "rollback"
        )?.[1]
        onRollback(true)
        throw new Error("deadlock victim")
      })
    ).rejects.toThrow("deadlock victim")
    expect(mocks.tx.rollback).not.toHaveBeenCalled()
  })
})

describe("dbErrorKind()", () => {
  const named = (name: string, props: object) =>
    Object.assign(new Error("x"), { name }, props)

  it.each([
    [{ number: 2627 }, "unique"],
    [{ number: 2601 }, "unique"],
    [
      {
        number: 547,
        message:
          'The DELETE statement conflicted with the REFERENCE constraint "FK_x".',
      },
      "foreign-key",
    ],
    [
      { number: 547, message: 'conflicted with the CHECK constraint "CK_x"' },
      null,
    ],
    [named("RequestError", { code: "ETIMEOUT" }), "timeout"],
    // tarn's TimeoutError as mssql rethrows it: its name stays "Error"
    [
      Object.assign(new (class TimeoutError extends Error {})("x"), {
        message:
          "Failed to acquire a connection from the pool: operation timed out for an unknown reason",
      }),
      "timeout",
    ],
    [
      new Error(
        "Failed to acquire a connection from the pool: operation timed out"
      ),
      "timeout",
    ],
    [named("ConnectionError", { code: "ELOGIN" }), "connection"],
    [{ code: "ESOCKET" }, "connection"],
    // Azure SQL's transient errors, raised during a query
    [named("RequestError", { number: 40613 }), "connection"],
    [named("RequestError", { number: 40197 }), "connection"],
    [named("RequestError", { number: 40501 }), "connection"],
    [named("RequestError", { number: 49918 }), "connection"],
    [named("RequestError", { number: 10928 }), "connection"],
    [{ number: 208 }, null],
  ])("%o → %s", async (err, kind) => {
    expect((await load()).dbErrorKind(err)).toBe(kind)
  })
})
