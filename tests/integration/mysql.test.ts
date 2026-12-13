import { runSuite, type DbModule } from "./_suite.ts"

runSuite({
  name: "mysql",
  envKeys: [
    "MYSQL_HOST",
    "MYSQL_PORT",
    "MYSQL_DATABASE",
    "MYSQL_USER",
    "MYSQL_PASSWORD",
    "MYSQL_SSL",
    "MYSQL_SSL_CA",
    "MYSQL_SSL_INSECURE",
  ],
  poolMaxKey: "MYSQL_POOL_MAX",
  timeoutKey: "MYSQL_QUERY_TIMEOUT_MS",
  load: async () => (await import("@/lib/db/mysql")) as unknown as DbModule,
  p: () => "?",
  createTables: [
    `CREATE TABLE plantilla_it_parent (
       code VARCHAR(20) PRIMARY KEY,
       name VARCHAR(200) NOT NULL UNIQUE
     ) ENGINE = InnoDB`,
    // A table-level FOREIGN KEY: MySQL ignores REFERENCES written on a column.
    `CREATE TABLE plantilla_it_child (
       id INT PRIMARY KEY,
       parent_code VARCHAR(20) NOT NULL,
       FOREIGN KEY (parent_code) REFERENCES plantilla_it_parent (code)
     ) ENGINE = InnoDB`,
  ],
  dropTables: [
    "DROP TABLE IF EXISTS plantilla_it_child",
    "DROP TABLE IF EXISTS plantilla_it_parent",
  ],
  // Real work, not SLEEP(): when MAX_EXECUTION_TIME stops a SLEEP(), MySQL
  // makes it return 1 and the query ends without an error (seen in CI). A
  // three-way cross join of the server's own column list runs for minutes,
  // and the limit interrupts it with error 3024.
  runaway:
    "SELECT COUNT(*) AS n FROM information_schema.COLUMNS AS a CROSS JOIN information_schema.COLUMNS AS b CROSS JOIN information_schema.COLUMNS AS c",
  // For pauses that finish on their own (pool and shutdown tests).
  sleep: (s) =>
    `SELECT 1 AS ok FROM (SELECT 1 AS one) AS t WHERE SLEEP(${s}) = 0`,
  bigint: "SELECT CAST(9223372036854775807 AS SIGNED) AS v",
  dates:
    "SELECT CAST('2026-11-01' AS DATE) AS d, CAST('2026-11-01 08:30:00' AS DATETIME) AS t",
  readDate: (v) => v as string,
  countSessions: `SELECT COUNT(*) AS n FROM performance_schema.session_connect_attrs
     WHERE ATTR_NAME = 'program_name' AND ATTR_VALUE = ?`,
  // KILL takes one id per statement. Run it all on one connection, so the
  // list excludes the connection doing the killing.
  killOtherSessions: async (db, name) => {
    await db.transaction(async (tx) => {
      const rows = await tx.query(
        `SELECT PROCESSLIST_ID AS id FROM performance_schema.session_connect_attrs
         WHERE ATTR_NAME = 'program_name' AND ATTR_VALUE = ?
           AND PROCESSLIST_ID <> CONNECTION_ID()`,
        [name]
      )
      for (const { id } of rows) await tx.execute("KILL ?", [Number(id)])
    })
  },
  timestampType: "DATETIME(3)",
  sessionTimeZone: { sql: "SELECT @@session.time_zone AS tz", utc: "+00:00" },
  readsBlockOnUncommitted: false,
})
