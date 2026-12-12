// Shared, driver-agnostic pieces of the MySQL, PostgreSQL and SQL Server
// modules: the result types, parameter and env helpers, the slow-query log and
// the application name. Type-only imports (e.g. QueryCell in a client
// component) are erased at build; the functions run on the server only.

import { z } from "zod"

import { siteConfig } from "../site.ts"

export type QueryCell = string | null

// A SELECT/SHOW/etc. yields `rows`; an INSERT/UPDATE/DELETE/DDL yields `ok`.
export type QueryOutcome =
  | {
      kind: "rows"
      columns: string[]
      rows: QueryCell[][]
      rowCount: number
      durationMs: number
    }
  | { kind: "ok"; affectedRows: number; insertId: string; durationMs: number }

/** What `execute()` returns for INSERT, UPDATE, DELETE and the like. */
export type ExecuteResult = {
  /** Rows the statement changed (0 when a WHERE matched nothing). */
  affectedRows: number
  /** MySQL's AUTO_INCREMENT id. SQL Server and PostgreSQL: use OUTPUT / RETURNING with query(). */
  insertId?: string
}

/**
 * Driver errors that data/ functions turn into their own results ("code"
 * taken, "in-use", a toast…), so they never match driver codes themselves.
 * null: anything else, which should be rethrown.
 */
export type DbErrorKind = "unique" | "foreign-key" | "timeout" | "connection"

// Coerce any driver-returned value into a display string (or null for SQL NULL),
// keeping the action's return value serializable across the server/client boundary.
export function formatCell(v: unknown): QueryCell {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v.toISOString()
  if (Buffer.isBuffer(v)) return `0x${v.toString("hex")}`
  if (typeof v === "object") return JSON.stringify(v)
  return String(v)
}

/**
 * Refuses `undefined` parameters. The drivers send them as NULL, and
 * `WHERE code = NULL` matches nothing: a typo (`input.codigo` for
 * `input.code`) would quietly return no rows instead of failing. Pass `null`
 * on purpose when NULL is meant.
 */
export function assertParams(params?: readonly unknown[]): void {
  params?.forEach((value, i) => {
    if (value === undefined) {
      throw new Error(
        `Query parameter ${i} is undefined. Pass null if NULL is intended.`
      )
    }
  })
}

/**
 * A DATE column as "YYYY-MM-DD", the data layer's date format (lib/dates.ts).
 * MySQL and PostgreSQL already return DATE columns as that string; SQL Server
 * returns a Date at UTC midnight (useUTC), so take its UTC date, never the
 * server's local one (which is the previous day in America/Guatemala).
 */
export function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10)
}

// ── Environment ────────────────────────────────────────────────────────────

const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v

/** A port or similar number; an empty variable (`MSSQL_PORT=`) means the default. */
export const envInt = (fallback: number) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(fallback)
  )

/** An optional "true" / "false" switch; empty means unset. */
export const envFlag = z.preprocess(
  emptyToUndefined,
  z.enum(["true", "false"]).optional()
)

/** An optional non-empty string; empty means unset. */
export const envText = z.preprocess(emptyToUndefined, z.string().optional())

/** Parses `schema` from process.env, or throws listing the bad variables (never their values). */
export function parseEnv<T extends z.ZodType>(
  schema: T,
  engine: string
): z.infer<T> {
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n")
    throw new Error(`Invalid ${engine} environment configuration:\n${issues}`)
  }
  return parsed.data
}

/** Default pool size: small in dev (hot reloads, several tabs), 10 in production. */
export const defaultPoolMax = () =>
  process.env.NODE_ENV === "development" ? 3 : 10

// ── TLS ────────────────────────────────────────────────────────────────────

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "[::1]"])

/**
 * Warns once per pool when a connection to another machine isn't encrypted.
 * Not an error: some internal networks run without TLS on purpose, but then
 * it must be a choice someone sees, not a default nobody noticed.
 */
export function warnIfPlaintext(
  engine: string,
  host: string | undefined,
  encrypted: boolean,
  hint: string
): void {
  if (encrypted || !host || LOOPBACK.has(host.toLowerCase())) return
  console.warn(
    `[${engine}] connecting to ${host} WITHOUT TLS: credentials and data travel unencrypted. ${hint}`
  )
}

// ── Slow queries ───────────────────────────────────────────────────────────

/**
 * Logs a statement that took longer than DB_SLOW_QUERY_MS (default 1000; 0
 * turns it off). Logs the duration and the start of the SQL text only: never
 * the parameters, which may hold personal data.
 */
export function logIfSlow(
  engine: string,
  sql: string,
  startedAt: number,
  /** What the duration includes beyond running the SQL, if anything. */
  includes?: string
) {
  const ms = Date.now() - startedAt
  const raw = process.env.DB_SLOW_QUERY_MS
  const limit = raw === undefined || raw.trim() === "" ? 1000 : Number(raw)
  if (!(limit > 0) || ms < limit) return
  const text = sql.replace(/\s+/g, " ").trim()
  const shown = text.length > 120 ? `${text.slice(0, 120)}…` : text
  const what = includes ? `${ms} ms, ${includes}` : `${ms} ms`
  console.warn(`[${engine}] slow query (${what}): ${shown}`)
}

// ── Shutdown ───────────────────────────────────────────────────────────────

/** How long a pool must stay idle after SIGTERM/SIGINT before it's closed. */
export const SHUTDOWN_QUIET_MS = 500
/** Close anyway after this long, so a stuck query can't hold the process. */
export const SHUTDOWN_MAX_WAIT_MS = 30_000

/**
 * Closes the pool on SIGTERM/SIGINT, but only once it has had no work for
 * SHUTDOWN_QUIET_MS. `next start` handles the same signals by finishing the
 * requests already in progress before it exits; closing the pool right away
 * would fail those requests' next query. The quiet window covers the gap
 * between two queries of one request. If Next exits first, the process ends
 * and the server sees the connections drop: harmless.
 *
 * Never calls process.exit(): in Next that's Next's job, and a plain Node
 * script ends by itself once the pool is closed.
 */
export function closeOnShutdown(
  engine: string,
  pool: { isBusy: () => boolean; close: () => Promise<unknown> }
): void {
  let closing: Promise<void> | undefined
  const onSignal = () => {
    closing ??= waitUntilIdle(pool.isBusy)
      .then(() => pool.close())
      .then(
        () => console.log(`[${engine}] pool closed`),
        (err: unknown) => console.error(`[${engine}] error closing pool:`, err)
      )
  }
  process.on("SIGTERM", onSignal)
  process.on("SIGINT", onSignal)
}

function waitUntilIdle(isBusy: () => boolean): Promise<void> {
  const started = Date.now()
  let idleSince: number | undefined
  return new Promise((resolve) => {
    const tick = () => {
      const now = Date.now()
      let busy = true
      try {
        busy = isBusy()
      } catch {
        busy = false // can't tell: don't hold the shutdown on it
      }
      idleSince = busy ? undefined : (idleSince ?? now)
      if (
        (idleSince !== undefined && now - idleSince >= SHUTDOWN_QUIET_MS) ||
        now - started >= SHUTDOWN_MAX_WAIT_MS
      ) {
        resolve()
        return
      }
      // unref: this timer alone never keeps the process alive.
      setTimeout(tick, 50).unref()
    }
    tick()
  })
}

// ── Identification ─────────────────────────────────────────────────────────

// The name each pool reports to the server (`program_name` in SQL Server and
// MySQL, `application_name` in Postgres), so a DBA can tell which app and
// environment owns a connection: "plantilla-production". It follows the site's
// name in lib/site.ts, so a project built from the template reports its own.
export const DB_APP_NAME = siteConfig.name
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "")

export function connectionAppName(): string {
  return `${DB_APP_NAME}-${process.env.NODE_ENV ?? "unknown"}`
}

/** Our own acquire-timeout message (getConnection in mysql.ts and postgres.ts). */
export const ACQUIRE_TIMEOUT_MESSAGE = "Timed out acquiring DB connection"
