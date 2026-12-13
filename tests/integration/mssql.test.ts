import sql from "mssql"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { dateOnly } from "@/lib/db/db-types"

import {
  configure,
  isConfigured,
  runSuite,
  type DbModule,
  type Dialect,
} from "./_suite.ts"

const dialect: Dialect = {
  name: "mssql",
  envKeys: [
    "MSSQL_HOST",
    "MSSQL_PORT",
    "MSSQL_INSTANCE",
    "MSSQL_DATABASE",
    "MSSQL_USER",
    "MSSQL_PASSWORD",
    "MSSQL_DOMAIN",
    "MSSQL_SSL_CA",
    "MSSQL_SSL_INSECURE",
  ],
  poolMaxKey: "MSSQL_POOL_MAX",
  timeoutKey: "MSSQL_QUERY_TIMEOUT_MS",
  load: async () => (await import("@/lib/db/mssql")) as unknown as DbModule,
  p: (i) => `@p${i}`,
  createTables: [
    `CREATE TABLE plantilla_it_parent (
       code VARCHAR(20) PRIMARY KEY,
       name NVARCHAR(200) NOT NULL UNIQUE
     )`,
    `CREATE TABLE plantilla_it_child (
       id INT PRIMARY KEY,
       parent_code VARCHAR(20) NOT NULL,
       FOREIGN KEY (parent_code) REFERENCES plantilla_it_parent (code)
     )`,
  ],
  dropTables: [
    "DROP TABLE IF EXISTS plantilla_it_child",
    "DROP TABLE IF EXISTS plantilla_it_parent",
  ],
  runaway: "WAITFOR DELAY '00:00:10'; SELECT 1 AS ok",
  sleep: (s) => {
    const ms = Math.round(s * 1000)
    const hh = (n: number, w = 2) => String(n).padStart(w, "0")
    const delay = `00:${hh(Math.floor(ms / 60_000))}:${hh(Math.floor(ms / 1000) % 60)}.${hh(ms % 1000, 3)}`
    return `WAITFOR DELAY '${delay}'; SELECT 1 AS ok`
  },
  bigint: "SELECT CAST(9223372036854775807 AS BIGINT) AS v",
  dates:
    "SELECT CAST('2026-11-01' AS DATE) AS d, CAST('2026-11-01T08:30:00' AS DATETIME2) AS t",
  readDate: (v) => dateOnly(v as Date),
  countSessions:
    "SELECT COUNT(*) AS n FROM sys.dm_exec_sessions WHERE program_name = @p0",
  // KILL takes no variables: build the statements and run them in one batch.
  killOtherSessions: async (db, name) => {
    await db.execute(
      `DECLARE @s NVARCHAR(MAX) = N'';
       SELECT @s = @s + N'KILL ' + CAST(session_id AS NVARCHAR(10)) + N';'
       FROM sys.dm_exec_sessions
       WHERE program_name = @p0 AND session_id <> @@SPID;
       EXEC (@s);`,
      [name]
    )
  },
  // Without READ_COMMITTED_SNAPSHOT, a plain read waits for another
  // transaction's uncommitted rows instead of skipping them.
  timestampType: "DATETIME2(3)",
  readsBlockOnUncommitted: true,
}

runSuite(dialect)

// The reason param() exists: a bare JS string goes as NVARCHAR, and against a
// VARCHAR column SQL Server converts the column (CONVERT_IMPLICIT) instead of
// seeking its index. Read from the actual plans, not assumed.
describe.skipIf(!isConfigured(dialect))("SQL Server parameter types", () => {
  type Mssql = typeof import("@/lib/db/mssql")
  let db: Mssql

  beforeAll(async () => {
    configure(dialect, 15_000, 5)
    db = await import("@/lib/db/mssql")
    await db.execute("DROP TABLE IF EXISTS plantilla_it_codes")
    await db.execute(
      "CREATE TABLE plantilla_it_codes (code VARCHAR(20) PRIMARY KEY, name NVARCHAR(50) NOT NULL)"
    )
    await db.execute(
      `INSERT INTO plantilla_it_codes (code, name)
       SELECT TOP (5000)
         'C-' + RIGHT('00000' + CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS VARCHAR(10)), 5),
         N'x'
       FROM sys.all_objects AS a CROSS JOIN sys.all_objects AS b`
    )
  })

  afterAll(async () => {
    await db?.execute("DROP TABLE IF EXISTS plantilla_it_codes").catch(() => {})
  })

  async function plan(value: unknown): Promise<string> {
    const req = (await db.getPool()).request()
    if (value instanceof db.TypedParam) req.input("p0", value.type, value.value)
    else req.input("p0", value)
    const result = await req.query(
      `SET STATISTICS XML ON;
       SELECT name FROM plantilla_it_codes WHERE code = @p0;
       SET STATISTICS XML OFF;`
    )
    const recordsets = result.recordsets as unknown as Record<
      string,
      unknown
    >[][]
    expect(recordsets[0]).toEqual([{ name: "x" }])
    return String(Object.values(recordsets[1][0])[0])
  }

  it("param(sql.VarChar) seeks the index, with no conversion", async () => {
    const xml = await plan(db.param(sql.VarChar(20), "C-04321"))
    expect(xml).toContain('PhysicalOp="Clustered Index Seek"')
    expect(xml).not.toContain("CONVERT_IMPLICIT")
  })

  it("a bare string goes as NVARCHAR and makes SQL Server convert the column", async () => {
    const xml = await plan("C-04321")
    expect(xml).toContain("CONVERT_IMPLICIT")
  })
})
