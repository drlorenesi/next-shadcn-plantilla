import "server-only"

// Helpful MySQL commands to check server connections:
// SHOW STATUS WHERE Variable_name = 'Threads_connected';
// SHOW FULL PROCESSLIST;
// SELECT CONNECTION_ID() AS id;
// SELECT * FROM performance_schema.session_connect_attrs
//   WHERE ATTR_NAME = 'program_name';   -- connections by application name

import mysql, {
  type FieldPacket,
  type Pool,
  type PoolConnection,
  type PoolOptions,
  type ResultSetHeader,
} from "mysql2/promise"
import { z } from "zod"

import {
  ACQUIRE_TIMEOUT_MESSAGE,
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
  warnIfPlaintext,
  type DbErrorKind,
  type ExecuteResult,
  type QueryOutcome,
} from "./db-types.ts"

declare global {
  var __dbPool: Pool | undefined
}

const envSchema = z.object({
  MYSQL_HOST: z.string().min(1),
  MYSQL_USER: z.string().min(1),
  MYSQL_DATABASE: z.string().min(1),
  MYSQL_PASSWORD: z.string().min(1),
  MYSQL_PORT: envInt(3306),
  // TLS verified against the system's CAs (managed services: PlanetScale,
  // Aiven, RDS with a public CA…). MYSQL_SSL_CA for a private CA.
  MYSQL_SSL: envFlag,
  MYSQL_SSL_CA: envText,
  MYSQL_SSL_INSECURE: envFlag,
  MYSQL_POOL_MAX: envInt(defaultPoolMax()),
  // Server-side limit for SELECTs (MAX_EXECUTION_TIME). Writes aren't bounded
  // by it: a write blocked on a lock waits for innodb_lock_wait_timeout (the
  // server's setting, 50 s by default; SET it per session to change it).
  MYSQL_QUERY_TIMEOUT_MS: envInt(30_000),
})

type Env = z.infer<typeof envSchema>

function buildSsl(env: Env): PoolOptions["ssl"] {
  // mysql2 verifies the certificate unless rejectUnauthorized is false.
  if (env.MYSQL_SSL_CA) return { ca: env.MYSQL_SSL_CA }
  if (env.MYSQL_SSL_INSECURE === "true") {
    console.warn(
      "[db] MYSQL_SSL_INSECURE=true — TLS without certificate verification. " +
        "Provide MYSQL_SSL_CA for MITM protection."
    )
    return { rejectUnauthorized: false }
  }
  if (env.MYSQL_SSL === "true") return {}
  // mysql2's default: no TLS at all.
  return undefined
}

function buildPoolOptions(env: Env): PoolOptions {
  const ssl = buildSsl(env)
  warnIfPlaintext(
    "db",
    env.MYSQL_HOST,
    ssl !== undefined,
    "Set MYSQL_SSL=true (or MYSQL_SSL_CA) to encrypt."
  )
  return {
    host: env.MYSQL_HOST,
    user: env.MYSQL_USER,
    database: env.MYSQL_DATABASE,
    password: env.MYSQL_PASSWORD,
    port: env.MYSQL_PORT,
    // DATETIME is read and written as UTC wall-clock time, like SQL Server's
    // useUTC and the PostgreSQL module, never in the machine's zone.
    timezone: "Z",
    // DATE columns come back as "YYYY-MM-DD" (the data layer's date format),
    // not as a Date at midnight that prints as the previous day in Guatemala.
    dateStrings: ["DATE"],
    // An object parameter is sent as a string, not expanded into
    // `key` = 'value' pairs inside the SQL.
    stringifyObjects: true,
    waitForConnections: true,
    connectionLimit: env.MYSQL_POOL_MAX,
    maxIdle: Math.min(5, env.MYSQL_POOL_MAX),
    idleTimeout: 60_000,
    // No cap on waiting requests (mysql2's queueLimit 0), like the SQL Server
    // and PostgreSQL pools: a burst queues and getConnection()'s acquire
    // timeout bounds the wait. A cap of 100 refused requests outright as soon
    // as 10 were busy and 100 waited, which a short burst reaches.
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    connectTimeout: 10_000,
    ssl,
    // Return BIGINT values as strings so JS Number precision (53 bits) can't
    // silently corrupt IDs / counters > 2^53. DECIMAL is already a string by default.
    supportBigNumbers: true,
    bigNumberStrings: true,
    // Surface this app in `performance_schema.session_connect_attrs` so a DBA
    // looking at the server can tell which app/env owns a connection.
    connectAttributes: {
      program_name: connectionAppName(),
    },
  }
}

// mysql2 has no public "connections in use" count; read its pool's queues and
// treat a missing field as idle, so a driver upgrade can't block shutdown.
type PoolInternals = {
  _allConnections?: { length: number }
  _freeConnections?: { length: number }
  _connectionQueue?: { length: number }
}

function registerShutdownHandlers(p: Pool) {
  const inner = (p as unknown as { pool?: PoolInternals }).pool
  closeOnShutdown("db", {
    isBusy: () =>
      (inner?._allConnections?.length ?? 0) >
        (inner?._freeConnections?.length ?? 0) ||
      (inner?._connectionQueue?.length ?? 0) > 0,
    close: () => p.end(),
  })
}

function createPool(): Pool {
  const env = parseEnv(envSchema, "MySQL")
  const p = mysql.createPool(buildPoolOptions(env))
  const timeoutMs = env.MYSQL_QUERY_TIMEOUT_MS

  // Bound SELECTs server-side so a single runaway query can't pin a pool slot.
  // MAX_EXECUTION_TIME is MySQL 5.7.4+ / 8.0+; on MariaDB or older servers the
  // statement errors — swallow it so the pool still works there.
  //
  // mysql2/promise's pool inherits the `connection` event from the underlying
  // callback pool without wrapping the emitted connection (see
  // node_modules/mysql2/lib/promise/pool.js: `inheritEvents(... 'connection' ...)`).
  // The runtime object is the callback PoolConnection — use its `.promise()`
  // upgrade to access promise-style query().
  p.on("connection", (conn) => {
    // mysql2 only attaches a one-time "error" listener to pooled connections,
    // so a second error on one (or an error after it's checked out) would be
    // an uncaught exception. The error also reaches the command in flight,
    // and mysql2 removes the dead connection from the pool itself.
    conn.on("error", () => {})
    const session = (conn as unknown as { promise(): PoolConnection }).promise()
    // The session's clock in UTC. `timezone: "Z"` makes mysql2 read and write
    // DATETIME as UTC, but TIMESTAMP columns and NOW() follow the server's
    // time_zone: on a server set to local time they'd come back shifted.
    // Like the SET below, this runs before the caller's first query (one
    // connection runs its commands in order).
    session
      .query("SET SESSION time_zone = '+00:00'")
      .catch((err: Error) =>
        console.warn("[db] could not set the session time zone:", err.message)
      )
    session
      .query(`SET SESSION MAX_EXECUTION_TIME = ${timeoutMs}`)
      .catch((err: Error) =>
        console.warn("[db] could not set MAX_EXECUTION_TIME:", err.message)
      )
  })

  // Close the pool on SIGINT/SIGTERM, once in-flight work is done, so MySQL
  // sees a clean COM_QUIT and does not increment Aborted_clients. createPool()
  // is memoized on globalThis.__dbPool, so these handlers are registered
  // exactly once per process — HMR does not accumulate them.
  registerShutdownHandlers(p)
  return p
}

// Cached on globalThis in every environment: in dev so hot reloads reuse the
// pool, and in production so a module that ends up bundled twice still shares
// one pool.
export function getPool(): Pool {
  return (globalThis.__dbPool ??= createPool())
}

// Acquire a connection with a timeout so a starved pool can't hang requests.
// If the timeout wins, the eventual connection is still released to prevent leaks.
//
// The default (12 s) is longer than connectTimeout (10 s), like the PostgreSQL
// module's: a slow first connection then reports its real error (refused,
// unreachable) instead of a misleading acquire timeout.
export async function getConnection(
  timeoutMs = 12_000
): Promise<PoolConnection> {
  const connPromise = getPool().getConnection()
  let timedOut = false

  connPromise
    .then((c) => {
      if (timedOut) c.release()
    })
    .catch(() => {})

  let timer: NodeJS.Timeout | undefined
  try {
    return await Promise.race([
      connPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true
          reject(new Error(`${ACQUIRE_TIMEOUT_MESSAGE} after ${timeoutMs}ms`))
        }, timeoutMs)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

// Quote an identifier (table/column name) for safe interpolation into SQL when
// a `?` placeholder can't be used — e.g. `SELECT * FROM ${escapeId(table)}`.
export const escapeId = mysql.escapeId

/** A query parameter. Objects are sent as strings (stringifyObjects). */
export type SqlParam = unknown

async function rowsOn<T extends object>(
  conn: PoolConnection,
  sql: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  assertParams(params)
  const start = Date.now()
  try {
    const [result] = await conn.query(sql, params as unknown[] | undefined)
    if (!Array.isArray(result)) {
      throw new Error(
        "query() is for statements that return rows; use execute()"
      )
    }
    return result as T[]
  } finally {
    logIfSlow("db", sql, start)
  }
}

async function executeOn(
  conn: PoolConnection,
  sql: string,
  params?: readonly SqlParam[]
): Promise<ExecuteResult> {
  assertParams(params)
  const start = Date.now()
  try {
    const [result] = await conn.query(sql, params as unknown[] | undefined)
    if (Array.isArray(result)) {
      throw new Error(
        "execute() is for statements that change rows; use query()"
      )
    }
    const header = result as ResultSetHeader
    const id = header.insertId as number | string | bigint | undefined
    return {
      affectedRows: header.affectedRows ?? 0,
      ...(id && String(id) !== "0" ? { insertId: String(id) } : {}),
    }
  } finally {
    logIfSlow("db", sql, start)
  }
}

async function withConnection<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getConnection()
  try {
    return await fn(conn)
  } finally {
    conn.release()
  }
}

// Run a statement that returns rows and get them as typed objects, for the
// data/ functions. Uses `?` placeholders. `T` describes the row; it isn't
// checked at runtime, so alias the columns to match it. BIGINT and DECIMAL come
// back as strings (`bigNumberStrings`), DATE as "YYYY-MM-DD", DATETIME and
// TIMESTAMP as a Date read as UTC.
export async function query<T extends object>(
  sql: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  return withConnection((conn) => rowsOn<T>(conn, sql, params))
}

/**
 * Run an INSERT, UPDATE, DELETE and the like and get how many rows it changed
 * (0 when the WHERE matched nothing: report the record as missing), plus the
 * AUTO_INCREMENT id of a new row. MySQL counts only rows whose values actually
 * changed: an UPDATE that sets the same values reports 0.
 */
export async function execute(
  sql: string,
  params?: readonly SqlParam[]
): Promise<ExecuteResult> {
  return withConnection((conn) => executeOn(conn, sql, params))
}

/** What a transaction's callback gets: query() and execute() on its connection. */
export type TransactionClient = {
  query<T extends object>(
    sql: string,
    params?: readonly SqlParam[]
  ): Promise<T[]>
  execute(sql: string, params?: readonly SqlParam[]): Promise<ExecuteResult>
}

/**
 * Run several statements as one unit: committed when `fn` returns, rolled
 * back when it throws (the error is rethrown). Await each statement before
 * the next: they share one connection.
 */
export async function transaction<T>(
  fn: (tx: TransactionClient) => Promise<T>
): Promise<T> {
  const conn = await getConnection()
  let broken = false
  try {
    await conn.beginTransaction()
    try {
      const result = await fn({
        query: (sql, params) => rowsOn(conn, sql, params),
        execute: (sql, params) => executeOn(conn, sql, params),
      })
      await conn.commit()
      return result
    } catch (err) {
      await conn.rollback().catch((rollbackErr: unknown) => {
        // A connection whose rollback failed may still hold the transaction:
        // never hand it back to the pool.
        broken = true
        console.error("[db] rollback failed:", rollbackErr)
      })
      throw err
    }
  } finally {
    if (broken) conn.destroy()
    else conn.release()
  }
}

const CONNECTION_CODES = new Set([
  "PROTOCOL_CONNECTION_LOST",
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "EPIPE",
])

/**
 * The kind of a failure, so data/ can turn a duplicate code or a record still
 * in use into its own result. null: anything else, which should be rethrown.
 */
export function dbErrorKind(err: unknown): DbErrorKind | null {
  if (!err || typeof err !== "object") return null
  const e = err as { errno?: number; code?: string; message?: string }
  if (e.errno === 1062) return "unique" // ER_DUP_ENTRY
  // 1451: a parent row still referenced; 1452: a child pointing nowhere.
  if (e.errno === 1451 || e.errno === 1452) return "foreign-key"
  if (e.errno === 3024) return "timeout" // MAX_EXECUTION_TIME exceeded
  if (e.message?.startsWith(ACQUIRE_TIMEOUT_MESSAGE)) return "timeout"
  if (e.code && CONNECTION_CODES.has(e.code)) return "connection"
  return null
}

/** One round trip to the server, for a readiness check. Throws when it can't. */
export async function ping(): Promise<void> {
  await withConnection((conn) => conn.ping())
}

// Run one SQL statement and return a normalized, display-only result (every
// cell a string or null). For generic tooling such as a SQL runner; data/
// functions should use `query()`.
export async function runQuery(
  sql: string,
  params?: readonly SqlParam[]
): Promise<QueryOutcome> {
  assertParams(params)
  return withConnection(async (conn) => {
    const start = Date.now()
    const [result, fields] = await conn.query(
      sql,
      params as unknown[] | undefined
    )
    const durationMs = Date.now() - start
    logIfSlow("db", sql, start)

    if (Array.isArray(result)) {
      const columns = ((fields as FieldPacket[] | undefined) ?? []).map(
        (f) => f.name
      )
      const rows = (result as Record<string, unknown>[]).map((row) =>
        columns.map((c) => formatCell(row[c]))
      )
      return { kind: "rows", columns, rows, rowCount: rows.length, durationMs }
    }

    const header = result as {
      affectedRows?: number
      insertId?: number | bigint
    }
    return {
      kind: "ok",
      affectedRows: header.affectedRows ?? 0,
      insertId: String(header.insertId ?? 0),
      durationMs,
    }
  })
}
