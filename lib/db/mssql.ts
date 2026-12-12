import "server-only"

import sql from "mssql"
import { z } from "zod"
import { connectionAppName, formatCell, type QueryOutcome } from "./db-types.ts"

// mssql is a CommonJS package without named ESM exports. Under native ESM
// ("type": "module", e.g. the db:check scripts) only the default import
// resolves; `import { ConnectionPool } from "mssql"` throws at load time.
const { ConnectionPool } = sql
type ConnectionPool = sql.ConnectionPool
type MssqlConfig = sql.config

declare global {
  var __mssqlConnect: Promise<ConnectionPool> | undefined
}

const isDev = process.env.NODE_ENV === "development"

const envSchema = z.object({
  MSSQL_HOST: z.string().min(1),
  MSSQL_PORT: z.coerce.number().int().positive().default(1433),
  MSSQL_DATABASE: z.string().min(1),
  MSSQL_USER: z.string().min(1),
  MSSQL_PASSWORD: z.string().min(1),
  MSSQL_SSL_CA: z.string().min(1).optional(),
  MSSQL_SSL_INSECURE: z.enum(["true", "false"]).optional(),
})

type Env = z.infer<typeof envSchema>

function parseEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n")
    throw new Error(`Invalid SQL Server environment configuration:\n${issues}`)
  }
  return parsed.data
}

function buildOptions(env: Env): MssqlConfig["options"] {
  if (env.MSSQL_SSL_CA) {
    return {
      encrypt: true,
      trustServerCertificate: false,
      cryptoCredentialsDetails: { ca: env.MSSQL_SSL_CA },
    }
  }
  if (env.MSSQL_SSL_INSECURE === "true") {
    console.warn(
      "[mssql] MSSQL_SSL_INSECURE=true — TLS without certificate verification. " +
        "Provide MSSQL_SSL_CA for MITM protection."
    )
    return { encrypt: true, trustServerCertificate: true }
  }
  return { encrypt: true, trustServerCertificate: false }
}

function buildPoolOptions(env: Env): MssqlConfig {
  return {
    server: env.MSSQL_HOST,
    port: env.MSSQL_PORT,
    database: env.MSSQL_DATABASE,
    user: env.MSSQL_USER,
    password: env.MSSQL_PASSWORD,
    pool: {
      max: isDev ? 3 : 10,
      min: 0,
      idleTimeoutMillis: 60_000,
      // Bound pool acquire/create/destroy in line with our request timeout —
      // tarn's defaults (30s / 30s / 5s) let callers wait longer than they were
      // promised by requestTimeout (15s).
      acquireTimeoutMillis: 15_000,
      createTimeoutMillis: 10_000,
      destroyTimeoutMillis: 5_000,
    },
    options: {
      ...buildOptions(env),
      // Surface this app in `sys.dm_exec_sessions.program_name` so a DBA can
      // tell which app/env owns a session.
      appName: connectionAppName(),
    },
    connectionTimeout: 10_000,
    requestTimeout: 15_000,
  }
}

function registerShutdownHandlers(p: ConnectionPool) {
  // SIGINT and SIGTERM both fire on dev-server shutdown; cache the in-flight
  // promise so p.close() runs at most once per process.
  let closing: Promise<void> | undefined
  const close = () => {
    closing ??= (async () => {
      try {
        await p.close()
        console.log("[mssql] pool closed")
      } catch (err) {
        console.error("[mssql] error closing pool:", err)
      }
    })()
    return closing
  }
  process.on("SIGTERM", close)
  process.on("SIGINT", close)
}

async function connect(): Promise<ConnectionPool> {
  const env = parseEnv()
  const p = new ConnectionPool(buildPoolOptions(env))

  // Without this listener, an error on an idle connection (e.g., the server
  // dropping it mid-idle) is thrown on the event loop and can crash the process.
  p.on("error", (err) => {
    console.error("[mssql] pool error:", err)
  })

  try {
    await p.connect()
  } catch (err) {
    // Clear the cached promise so the next caller retries after the config is
    // fixed; otherwise a single bad startup connect would poison this module
    // for the life of the process. Close what the failed attempt opened.
    globalThis.__mssqlConnect = undefined
    p.close().catch(() => {})
    throw err
  }

  // Only a pool that connected gets shutdown handlers. A failed attempt (wrong
  // password, VPN down) is retried with a new pool, and registering before
  // connect added a SIGINT/SIGTERM pair per retry. The cached promise makes
  // this run once per successful pool, so HMR doesn't accumulate them either.
  // Avoid process.exit() so HTTP drain / in-flight work can finish.
  registerShutdownHandlers(p)
  return p
}

// Cached on globalThis in every environment: in dev so hot reloads reuse the
// pool, and in production so a module that ends up bundled twice still shares
// one pool.
export function getPool(): Promise<ConnectionPool> {
  return (globalThis.__mssqlConnect ??= connect())
}

// ── Parameters ─────────────────────────────────────────────────────────────
//
// A bare value lets mssql infer the SQL type, and it sends every JS string as
// NVarChar. Comparing that with a VARCHAR column makes SQL Server convert the
// column on every row (CONVERT_IMPLICIT), so it can't seek the column's index:
// a lookup by code becomes a full scan. For key and indexed VARCHAR/CHAR
// columns, pass the column's type with `param()`:
//
//   import sql from "mssql"
//   await query<Row>(
//     "SELECT ... FROM Productos WHERE Codigo = @p0",
//     [param(sql.VarChar(20), code)]
//   )

type SqlType = sql.ISqlType | (() => sql.ISqlType)

// Plain fields, not constructor parameter properties: the db:check scripts load
// this file with Node's type stripping, which only accepts erasable syntax.
export class TypedParam {
  readonly type: SqlType
  readonly value: unknown
  constructor(type: SqlType, value: unknown) {
    this.type = type
    this.value = value
  }
}

export function param(type: SqlType, value: unknown): TypedParam {
  return new TypedParam(type, value)
}

export type SqlParam = TypedParam | unknown

// Positional params are bound as `@p0`, `@p1`, … — reference them that way in `text`.
async function request(params?: readonly SqlParam[]): Promise<sql.Request> {
  const req = (await getPool()).request()
  params?.forEach((p, i) => {
    if (p instanceof TypedParam) req.input(`p${i}`, p.type, p.value)
    else req.input(`p${i}`, p)
  })
  return req
}

// Run a statement that returns rows and get them as typed objects, for the
// data/ functions. `T` describes the row; it isn't checked at runtime, so
// alias the columns (`P.[Codigo Alt] AS partNumber`) to match it. Values keep
// mssql's types: INT and DECIMAL are numbers (DECIMAL as a float: CAST it to
// VARCHAR when exact digits matter), BIGINT is a string, dates are Date.
export async function query<T extends object>(
  text: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  const result = await (await request(params)).query<T>(text)
  return result.recordset ?? []
}

// Run one SQL statement and return a normalized, display-only result (every
// cell a string or null). For generic tooling such as a SQL runner; data/
// functions should use `query()`.
export async function runQuery(
  text: string,
  params?: readonly SqlParam[]
): Promise<QueryOutcome> {
  const req = await request(params)

  const start = Date.now()
  const result = await req.query(text)
  const durationMs = Date.now() - start

  // A row-returning statement populates `recordset`; a write reports counts in
  // `rowsAffected` (one entry per statement).
  if (result.recordset) {
    const columns = result.recordset.length
      ? Object.keys(result.recordset[0])
      : Object.keys(result.recordset.columns ?? {})
    const rows = (result.recordset as Record<string, unknown>[]).map((row) =>
      columns.map((c) => formatCell(row[c]))
    )
    return { kind: "rows", columns, rows, rowCount: rows.length, durationMs }
  }

  return {
    kind: "ok",
    affectedRows: result.rowsAffected?.[0] ?? 0,
    insertId: "0",
    durationMs,
  }
}
