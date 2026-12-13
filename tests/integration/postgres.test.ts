import { runSuite, type DbModule } from "./_suite.ts"

runSuite({
  name: "postgres",
  envKeys: [
    "DATABASE_URL",
    "POSTGRES_SSL",
    "POSTGRES_SSL_CA",
    "POSTGRES_SSL_INSECURE",
  ],
  poolMaxKey: "POSTGRES_POOL_MAX",
  timeoutKey: "POSTGRES_QUERY_TIMEOUT_MS",
  load: async () => (await import("@/lib/db/postgres")) as unknown as DbModule,
  p: (i) => `$${i + 1}`,
  createTables: [
    `CREATE TABLE plantilla_it_parent (
       code varchar(20) PRIMARY KEY,
       name varchar(200) NOT NULL UNIQUE
     )`,
    `CREATE TABLE plantilla_it_child (
       id int PRIMARY KEY,
       parent_code varchar(20) NOT NULL,
       FOREIGN KEY (parent_code) REFERENCES plantilla_it_parent (code)
     )`,
  ],
  dropTables: [
    "DROP TABLE IF EXISTS plantilla_it_child",
    "DROP TABLE IF EXISTS plantilla_it_parent",
  ],
  runaway: "SELECT 1 AS ok FROM pg_sleep(10)",
  sleep: (s) => `SELECT 1 AS ok FROM pg_sleep(${s})`,
  bigint: "SELECT 9223372036854775807::bigint AS v",
  dates: "SELECT DATE '2026-11-01' AS d, TIMESTAMP '2026-11-01 08:30:00' AS t",
  readDate: (v) => v as string,
  countSessions:
    "SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name = $1",
  killOtherSessions: async (db, name) => {
    await db.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE application_name = $1 AND pid <> pg_backend_pid()`,
      [name]
    )
  },
  timestampType: "timestamp(3)",
  readsBlockOnUncommitted: false,
})
