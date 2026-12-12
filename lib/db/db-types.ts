// Shared, driver-agnostic query result contract used by the MySQL, PostgreSQL,
// and SQL Server modules so the UI can render any database's output uniformly.
// Type-only imports (e.g. QueryCell in a client component) are erased at build;
// formatCell is server-only in practice (it runs inside each driver's runQuery).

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

// Coerce any driver-returned value into a display string (or null for SQL NULL),
// keeping the action's return value serializable across the server/client boundary.
export function formatCell(v: unknown): QueryCell {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v.toISOString()
  if (Buffer.isBuffer(v)) return `0x${v.toString("hex")}`
  if (typeof v === "object") return JSON.stringify(v)
  return String(v)
}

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
