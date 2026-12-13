import "server-only"

// This module assumes a DIRECT Postgres connection that owns its session.
// Transaction-mode poolers (Neon "-pooler" endpoint, Supabase port 6543,
// stand-alone PgBouncer in transaction mode, AWS RDS Proxy) silently break the
// guarantees this module is built around — `statement_timeout` and
// `idle_in_transaction_session_timeout` get wiped between transactions, and
// pg's implicit prepared-statement caching degrades.
//
// Configure DATABASE_URL to point at the direct endpoint. If you need a
// transaction-mode pooler in front of the app for scale reasons, push the
// timeouts into the server-side defaults (ALTER ROLE … SET statement_timeout)
// instead of relying on per-session SET. docs/db-modules/postgres-testing-report.md
// has the trade-off table.

import {
  Pool,
  types,
  type PoolClient,
  type PoolConfig,
  type QueryResultRow,
} from "pg"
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
  var __pgPool: Pool | undefined
}

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  // TLS verified against the system's CAs. Same as `?sslmode=verify-full`.
  POSTGRES_SSL: envFlag,
  POSTGRES_SSL_CA: envText,
  POSTGRES_SSL_INSECURE: envFlag,
  POSTGRES_POOL_MAX: envInt(defaultPoolMax()),
  POSTGRES_QUERY_TIMEOUT_MS: envInt(30_000),
})

type Env = z.infer<typeof envSchema>

function buildSsl(env: Env): PoolConfig["ssl"] {
  if (env.POSTGRES_SSL_CA) return { ca: env.POSTGRES_SSL_CA }
  if (env.POSTGRES_SSL_INSECURE === "true") {
    console.warn(
      "[postgres] POSTGRES_SSL_INSECURE=true — TLS without certificate verification. " +
        "Provide POSTGRES_SSL_CA for MITM protection."
    )
    return { rejectUnauthorized: false }
  }
  // pg verifies the certificate by default once `ssl` is set.
  if (env.POSTGRES_SSL === "true") return {}
  return undefined
}

// URL parameters that pg turns into its own `ssl` setting. pg applies the URL
// after the config object, so any of them would silently replace the `ssl`
// built from POSTGRES_SSL_* (dropping the CA, or the insecure opt-in).
const URL_SSL_PARAMS = [
  "ssl",
  "sslmode",
  "sslcert",
  "sslkey",
  "sslrootcert",
  "sslnegotiation",
  "uselibpqcompat",
]

type Target = { connectionString: string; host?: string; urlTls: boolean }

function parseTarget(url: string, stripTls: boolean): Target {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    // Not a URL pg's parser also understands? Leave it to pg to report.
    return { connectionString: url, urlTls: false }
  }
  const q = parsed.searchParams
  const sslmode = q.get("sslmode")
  const urlTls =
    (sslmode !== null && sslmode !== "disable") ||
    q.get("ssl") === "true" ||
    q.get("ssl") === "1" ||
    q.get("sslnegotiation") === "direct" ||
    q.has("sslrootcert")
  if (stripTls) URL_SSL_PARAMS.forEach((name) => q.delete(name))
  return {
    connectionString: stripTls ? parsed.toString() : url,
    // `?host=/var/run/postgresql` (a Unix socket) has no TCP host to warn about.
    host: q.get("host") ?? (parsed.hostname || undefined),
    urlTls,
  }
}

// How pg returns dates. pg's defaults read both in the *machine's* time zone,
// so a dev laptop and a server in another zone would disagree:
// - date (1082): kept as the "YYYY-MM-DD" string (the data layer's format).
// - timestamp without time zone (1114): read as UTC, like MySQL (timezone "Z")
//   and SQL Server (useUTC). timestamptz (1184) already carries its zone.
const timestamptz = types.getTypeParser(types.builtins.TIMESTAMPTZ)
const typeParsers: NonNullable<PoolConfig["types"]> = {
  getTypeParser: ((oid: number, format?: "text" | "binary") => {
    if (format !== "binary") {
      if (oid === types.builtins.DATE) return (value: string) => value
      if (oid === types.builtins.TIMESTAMP) {
        return (value: string) =>
          timestamptz(/infinity$/.test(value) ? value : `${value}+00`)
      }
    }
    return types.getTypeParser(oid, format)
  }) as NonNullable<PoolConfig["types"]>["getTypeParser"],
}

function buildPoolOptions(env: Env): PoolConfig {
  const ssl = buildSsl(env)
  const target = parseTarget(env.DATABASE_URL, ssl !== undefined)
  warnIfPlaintext(
    "postgres",
    target.host,
    ssl !== undefined || target.urlTls,
    "Set POSTGRES_SSL=true (or ?sslmode=verify-full) to encrypt."
  )
  const timeout = env.POSTGRES_QUERY_TIMEOUT_MS
  return {
    connectionString: target.connectionString,
    ...(ssl !== undefined ? { ssl } : {}),
    max: env.POSTGRES_POOL_MAX,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 0,
    types: typeParsers,
    // Surface this app in `pg_stat_activity.application_name` so a DBA can tell
    // which app/env owns a connection.
    application_name: connectionAppName(),
    // Server-side bounds so a runaway query / abandoned transaction can't pin
    // a pool slot or block autovacuum.
    statement_timeout: timeout,
    idle_in_transaction_session_timeout: Math.max(60_000, timeout),
  }
}

function registerShutdownHandlers(p: Pool) {
  closeOnShutdown("postgres", {
    isBusy: () => p.totalCount > p.idleCount || p.waitingCount > 0,
    close: () => p.end(),
  })
}

function createPool(): Pool {
  const env = parseEnv(envSchema, "PostgreSQL")
  const options = buildPoolOptions(env)
  const p = new Pool(options)

  // Belt-and-suspenders for the timeouts: pg sends `statement_timeout` and
  // `idle_in_transaction_session_timeout` from `buildPoolOptions` as startup
  // parameters in the connection packet, but **Neon silently drops them** (we
  // verified this with `pg_settings.source` — application_name comes through
  // with source=client, the timeouts don't). Issuing `SET` here, in the
  // `connect` handler, creates a session-level override that no
  // server/role/database default can shadow.
  //
  // The fire-and-forget pattern is safe because pg's per-client query queue
  // serializes all calls on a given client — any caller's first query after
  // the connect event will queue *behind* this SET and only run once it
  // commits.
  const setTimeouts =
    `SET statement_timeout = ${Number(options.statement_timeout)}; ` +
    `SET idle_in_transaction_session_timeout = ${Number(options.idle_in_transaction_session_timeout)}`
  p.on("connect", (client) => {
    // A client the server cuts while a request has it checked out emits
    // "error" with no listener of pg-pool's attached (that one is only there
    // while the client is idle), and Node turns it into an uncaught
    // exception that kills the process. The error also reaches the query in
    // flight, and pg-pool discards the client on release (it's no longer
    // queryable), so this listener only has to exist. Idle-client errors are
    // logged by the pool's own "error" listener below.
    client.on("error", () => {})
    client
      .query(setTimeouts)
      .catch((err: Error) =>
        console.error(
          "[postgres] failed to apply session timeouts:",
          err.message
        )
      )
  })

  // Without this listener, an error on an idle client (e.g., the DB closing a
  // connection mid-idle) is thrown on the event loop and can crash the process.
  p.on("error", (err) => {
    console.error("[postgres] idle client error:", err)
  })

  // Close the pool on SIGINT/SIGTERM, once in-flight work is done, so
  // connections shut down cleanly. createPool() is memoized on
  // globalThis.__pgPool, so these handlers are registered exactly once per
  // process — HMR does not accumulate them.
  registerShutdownHandlers(p)
  return p
}

// Cached on globalThis in every environment: in dev so hot reloads reuse the
// pool, and in production so a module that ends up bundled twice still shares
// one pool.
export function getPool(): Pool {
  return (globalThis.__pgPool ??= createPool())
}

// Acquire a client with a timeout so a starved pool can't hang requests.
// If the timeout wins, the eventual client is still released to prevent leaks.
//
// The default (12 s) is deliberately longer than connectionTimeoutMillis (10 s).
// Neon suspends idle compute, and the first connection after a suspend took
// more than 5 s in our smoke checks. With a shorter acquire timeout, the first
// request after idle fails even though the connection would have succeeded.
// Keeping it above 10 s lets pg's own connect timeout report the real error
// when the server is actually unreachable.
export async function getConnection(timeoutMs = 12_000): Promise<PoolClient> {
  const connPromise = getPool().connect()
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

/** A query parameter (`$1`, `$2`…). */
export type SqlParam = unknown

// pg sends a Date parameter in the *machine's* zone ("09:00-06:00" on a
// server in Guatemala). A `timestamp` column (without time zone) drops that
// offset and stores 09:00, which this module then reads back as 09:00 UTC:
// six hours off. Sending the UTC ISO string instead stores the UTC wall-clock
// time in `timestamp` (PostgreSQL ignores the zone there), the right instant
// in `timestamptz`, and the UTC date in `date`, matching how dates are read
// (typeParsers) and how MySQL and SQL Server send them. pg's own switch for
// this (defaults.parseInputDatesAsUTC) is process-wide, so it's done here.
function toUtc(value: unknown): unknown {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? value : value.toISOString()
  }
  if (Array.isArray(value)) return value.map(toUtc)
  return value
}

async function run<T extends QueryResultRow>(
  client: PoolClient,
  sql: string,
  params?: readonly SqlParam[]
) {
  assertParams(params)
  const start = Date.now()
  try {
    return await client.query<T>(sql, params?.map(toUtc))
  } finally {
    logIfSlow("postgres", sql, start)
  }
}

// A client whose query failed is still handed back with release(): pg-pool
// checks that it's still usable and discards it when the connection broke.
async function withClient<T>(fn: (client: PoolClient) => Promise<T>) {
  const client = await getConnection()
  try {
    return await fn(client)
  } finally {
    client.release()
  }
}

// Run a statement that returns rows (SELECT, or INSERT … RETURNING) and get them
// as typed objects, for the data/ functions. Uses `$1` placeholders. `T`
// describes the row; it isn't checked at runtime, so alias the columns to
// match it. bigint and numeric come back as strings (pg keeps their precision),
// date as "YYYY-MM-DD", timestamp as a Date read as UTC.
export async function query<T extends QueryResultRow>(
  sql: string,
  params?: readonly SqlParam[]
): Promise<T[]> {
  return withClient(async (client) => (await run<T>(client, sql, params)).rows)
}

/**
 * Run an INSERT, UPDATE, DELETE and the like and get how many rows it changed
 * (0 when the WHERE matched nothing: report the record as missing). For a new
 * row's id, use `RETURNING id` with query() instead.
 */
export async function execute(
  sql: string,
  params?: readonly SqlParam[]
): Promise<ExecuteResult> {
  return withClient(async (client) => ({
    affectedRows: (await run(client, sql, params)).rowCount ?? 0,
  }))
}

/** What a transaction's callback gets: query() and execute() on its connection. */
export type TransactionClient = {
  query<T extends QueryResultRow>(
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
  const client = await getConnection()
  let broken: Error | undefined
  try {
    await client.query("BEGIN")
    try {
      const result = await fn({
        query: async <R extends QueryResultRow>(
          sql: string,
          params?: readonly SqlParam[]
        ) => (await run<R>(client, sql, params)).rows,
        execute: async (sql, params) => ({
          affectedRows: (await run(client, sql, params)).rowCount ?? 0,
        }),
      })
      await client.query("COMMIT")
      return result
    } catch (err) {
      await client.query("ROLLBACK").catch((rollbackErr: Error) => {
        // A client whose rollback failed may still hold the transaction:
        // release(err) destroys it instead of returning it to the pool.
        broken = rollbackErr
        console.error("[postgres] rollback failed:", rollbackErr)
      })
      throw err
    }
  } finally {
    client.release(broken)
  }
}

/**
 * The kind of a failure, so data/ can turn a duplicate code or a record still
 * in use into its own result. null: anything else, which should be rethrown.
 */
export function dbErrorKind(err: unknown): DbErrorKind | null {
  if (!err || typeof err !== "object") return null
  const e = err as { code?: string; message?: string }
  if (e.code === "23505") return "unique" // unique_violation
  if (e.code === "23503") return "foreign-key" // foreign_key_violation
  if (e.code === "57014") return "timeout" // query_canceled (statement_timeout)
  if (e.message?.startsWith(ACQUIRE_TIMEOUT_MESSAGE)) return "timeout"
  // pg-pool's own wait for a free client (connectionTimeoutMillis, 10 s) ends
  // before getConnection()'s 12 s, so a pool with every client busy fails here.
  if (e.message === "timeout exceeded when trying to connect") return "timeout"
  // 08xxx: connection exceptions; 57P01–03: the server is shutting down or
  // can't accept connections yet.
  if (e.code?.startsWith("08") || /^57P0[1-3]$/.test(e.code ?? "")) {
    return "connection"
  }
  if (
    e.code &&
    /^(ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|EHOSTUNREACH|EPIPE)$/.test(
      e.code
    )
  ) {
    return "connection"
  }
  if (/Connection terminated|timeout expired/i.test(e.message ?? "")) {
    return "connection"
  }
  return null
}

/** One round trip to the server, for a readiness check. Throws when it can't. */
export async function ping(): Promise<void> {
  await query("SELECT 1")
}

// Run one SQL statement and return a normalized, display-only result (every
// cell a string or null). For generic tooling such as a SQL runner; data/
// functions should use `query()`.
export async function runQuery(
  sql: string,
  params?: readonly SqlParam[]
): Promise<QueryOutcome> {
  return withClient(async (client) => {
    const start = Date.now()
    const result = await run(client, sql, params)
    const durationMs = Date.now() - start

    // A row-returning statement (SELECT, or INSERT … RETURNING) exposes column
    // metadata in `fields`; a plain write reports affected rows via `rowCount`.
    if (result.fields?.length) {
      const columns = result.fields.map((f) => f.name)
      const rows = (result.rows as Record<string, unknown>[]).map((row) =>
        columns.map((c) => formatCell(row[c]))
      )
      return { kind: "rows", columns, rows, rowCount: rows.length, durationMs }
    }

    return {
      kind: "ok",
      affectedRows: result.rowCount ?? 0,
      insertId: "0",
      durationMs,
    }
  })
}
