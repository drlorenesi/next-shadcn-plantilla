import "server-only"

import sql from "mssql"
import { z } from "zod"

import {
  assertParams,
  closeOnShutdown,
  connectionAppName,
  defaultPoolMax,
  envFlag,
  envInt,
  envText,
  formatCell,
  logIfSlow,
  parseEnv,
  type DbErrorKind,
  type ExecuteResult,
  type QueryOutcome,
} from "./db-types.ts"

// mssql is a CommonJS package without named ESM exports. Under native ESM
// ("type": "module", e.g. the db:check scripts) only the default import
// resolves; `import { ConnectionPool } from "mssql"` throws at load time.
const { ConnectionPool, Request, Transaction } = sql
type ConnectionPool = sql.ConnectionPool
type MssqlConfig = sql.config

declare global {
  var __mssqlConnect: Promise<ConnectionPool> | undefined
}

const envSchema = z.object({
  MSSQL_HOST: z.string().min(1),
  // Ignored with MSSQL_INSTANCE: SQL Server Browser gives the instance's port.
  MSSQL_PORT: envInt(1433),
  // A named instance (the part after the backslash in SERVER\INSTANCE).
  MSSQL_INSTANCE: envText,
  MSSQL_DATABASE: z.string().min(1),
  MSSQL_USER: z.string().min(1),
  MSSQL_PASSWORD: z.string().min(1),
  // Windows (NTLM) login: the domain of MSSQL_USER. Unset means a SQL login.
  MSSQL_DOMAIN: envText,
  MSSQL_SSL_CA: envText,
  MSSQL_SSL_INSECURE: envFlag,
  MSSQL_POOL_MAX: envInt(defaultPoolMax()),
  MSSQL_QUERY_TIMEOUT_MS: envInt(15_000),
})

type Env = z.infer<typeof envSchema>

function buildTlsOptions(env: Env): MssqlConfig["options"] {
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
  const queryTimeout = env.MSSQL_QUERY_TIMEOUT_MS
  return {
    server: env.MSSQL_HOST,
    port: env.MSSQL_INSTANCE ? undefined : env.MSSQL_PORT,
    database: env.MSSQL_DATABASE,
    user: env.MSSQL_USER,
    password: env.MSSQL_PASSWORD,
    // mssql switches to NTLM when `domain` is set.
    domain: env.MSSQL_DOMAIN,
    pool: {
      max: env.MSSQL_POOL_MAX,
      min: 0,
      idleTimeoutMillis: 60_000,
      // Bound pool acquire/create/destroy in line with the request timeout —
      // tarn's defaults (30s / 30s / 5s) let callers wait longer than they were
      // promised by requestTimeout.
      acquireTimeoutMillis: queryTimeout,
      createTimeoutMillis: 10_000,
      destroyTimeoutMillis: 5_000,
    },
    options: {
      ...buildTlsOptions(env),
      instanceName: env.MSSQL_INSTANCE,
      // Surface this app in `sys.dm_exec_sessions.program_name` so a DBA can
      // tell which app/env owns a session.
      appName: connectionAppName(),
    },
    connectionTimeout: 10_000,
    requestTimeout: queryTimeout,
  }
}

function registerShutdownHandlers(p: ConnectionPool) {
  closeOnShutdown("mssql", {
    // borrowed: connections in use (a transaction holds one); pending: callers
    // waiting for one.
    isBusy: () => p.borrowed + p.pending > 0,
    close: () => p.close(),
  })
}

async function connect(): Promise<ConnectionPool> {
  const env = parseEnv(envSchema, "SQL Server")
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

/** A bare value (its type inferred by mssql) or a `param(type, value)`. */
export type SqlParam = unknown

// Positional params are bound as `@p0`, `@p1`, … — reference them that way in `text`.
function bind(req: sql.Request, params?: readonly SqlParam[]): sql.Request {
  assertParams(params?.map((p) => (p instanceof TypedParam ? p.value : p)))
  params?.forEach((p, i) => {
    if (p instanceof TypedParam) req.input(`p${i}`, p.type, p.value)
    else req.input(`p${i}`, p)
  })
  return req
}

// mssql takes a connection from the pool inside req.query(), so a statement's
// time includes waiting for a free one. When the pool is busy, the slow-query
// log shows that wait, not a slow statement.
const WAIT_NOTE = "including any wait for a free connection"

// Each statement runs on a Request: from the pool, or inside a transaction.
// mssql sends every query() through sp_executesql, parameters or not, so a
// #temp table only lasts for the call that creates it: create and use it in
// one statement, or use a real table.

async function rowsOn<T extends object>(
  req: sql.Request,
  text: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  bind(req, params)
  const start = Date.now()
  try {
    const result = await req.query<T>(text)
    return result.recordset ?? []
  } finally {
    logIfSlow("mssql", text, start, WAIT_NOTE)
  }
}

async function executeOn(
  req: sql.Request,
  text: string,
  params?: readonly SqlParam[]
): Promise<ExecuteResult> {
  bind(req, params)
  const start = Date.now()
  try {
    const result = await req.query(text)
    // One entry per statement; a trigger's own changes add entries, so sum them.
    const affectedRows = (result.rowsAffected ?? []).reduce((a, b) => a + b, 0)
    return { affectedRows }
  } finally {
    logIfSlow("mssql", text, start, WAIT_NOTE)
  }
}

// Run a statement that returns rows and get them as typed objects, for the
// data/ functions. `T` describes the row; it isn't checked at runtime, so
// alias the columns (`P.[Codigo Alt] AS partNumber`) to match it. Values keep
// mssql's types: INT and DECIMAL are numbers (DECIMAL as a float: CAST it to
// VARCHAR when exact digits matter), BIGINT is a string, DATETIME is a Date
// read as UTC, and DATE a Date at UTC midnight: turn it into "YYYY-MM-DD" with
// dateOnly() from db-types.ts.
export async function query<T extends object>(
  text: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  return rowsOn<T>((await getPool()).request(), text, params)
}

/**
 * Run an INSERT, UPDATE, DELETE or MERGE and get how many rows it changed (0
 * when the WHERE matched nothing: report the record as missing). For a new
 * row's id, use `OUTPUT INSERTED.Id` with query() instead.
 */
export async function execute(
  text: string,
  params?: readonly SqlParam[]
): Promise<ExecuteResult> {
  return executeOn((await getPool()).request(), text, params)
}

/** What a transaction's callback gets: query() and execute() on its connection. */
export type TransactionClient = {
  query<T extends object>(
    text: string,
    params?: readonly SqlParam[]
  ): Promise<T[]>
  execute(text: string, params?: readonly SqlParam[]): Promise<ExecuteResult>
}

/**
 * Run several statements as one unit: committed when `fn` returns, rolled
 * back when it throws (the error is rethrown). Await each statement before
 * the next: a transaction is one connection, and SQL Server refuses two
 * requests on it at once.
 */
export async function transaction<T>(
  fn: (tx: TransactionClient) => Promise<T>
): Promise<T> {
  const tx = new Transaction(await getPool())
  await tx.begin()
  // Some errors make SQL Server roll the transaction back by itself (deadlock,
  // XACT_ABORT); mssql reports it here, and a second rollback would throw.
  let rolledBack = false
  tx.on("rollback", () => {
    rolledBack = true
  })
  try {
    const result = await fn({
      query: (text, params) => rowsOn(new Request(tx), text, params),
      execute: (text, params) => executeOn(new Request(tx), text, params),
    })
    await tx.commit()
    return result
  } catch (err) {
    if (!rolledBack) {
      await tx.rollback().catch((rollbackErr: unknown) => {
        console.error("[mssql] rollback failed:", rollbackErr)
      })
    }
    throw err
  }
}

/**
 * The kind of a failure, so data/ can turn a duplicate code or a record still
 * in use into its own result. null: anything else, which should be rethrown.
 */
// Azure SQL's transient errors: the database is briefly unavailable
// (failover, maintenance, a serverless database resuming, a busy service or
// a resource limit). They can arrive during a query, as a numbered error
// rather than a ConnectionError, and mean "try again shortly". From
// Microsoft's "Troubleshoot transient connection errors" list for Azure SQL
// Database. The module doesn't retry them itself: a retried write may
// already have been applied.
const AZURE_TRANSIENT = new Set([
  615, 926, 4060, 4221, 10053, 10054, 10060, 10928, 10929, 40143, 40197, 40501,
  40540, 40613, 42108, 42109, 49918, 49919, 49920,
])

export function dbErrorKind(err: unknown): DbErrorKind | null {
  if (!err || typeof err !== "object") return null
  const e = err as {
    name?: string
    code?: string
    number?: number
    message?: string
  }
  // 2627: PRIMARY KEY / UNIQUE constraint; 2601: unique index.
  if (e.number === 2627 || e.number === 2601) return "unique"
  // 547 covers every constraint conflict; only FOREIGN KEY ones mean "in use".
  if (e.number === 547 && /FOREIGN KEY|REFERENCE/i.test(e.message ?? "")) {
    return "foreign-key"
  }
  if (e.name === "RequestError" && e.code === "ETIMEOUT") return "timeout"
  // A pool with no free connection: tarn's TimeoutError, whose `name` stays
  // "Error" (the class never sets it), so match the class and the message
  // mssql gives it instead.
  if (
    (err as object).constructor?.name === "TimeoutError" ||
    e.message?.startsWith("Failed to acquire a connection from the pool")
  ) {
    return "timeout"
  }
  if (e.name === "ConnectionError") return "connection"
  if (e.code === "ESOCKET" || e.code === "ECONNCLOSED") return "connection"
  if (e.number !== undefined && AZURE_TRANSIENT.has(e.number)) {
    return "connection"
  }
  return null
}

/** One round trip to the server, for a readiness check. Throws when it can't. */
export async function ping(): Promise<void> {
  await query("SELECT 1 AS ok")
}

// Run one SQL statement and return a normalized, display-only result (every
// cell a string or null). For generic tooling such as a SQL runner; data/
// functions should use `query()`.
export async function runQuery(
  text: string,
  params?: readonly SqlParam[]
): Promise<QueryOutcome> {
  const req = bind((await getPool()).request(), params)

  const start = Date.now()
  const result = await req.query(text)
  const durationMs = Date.now() - start
  logIfSlow("mssql", text, start, WAIT_NOTE)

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
