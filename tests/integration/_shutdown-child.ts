// Run by _suite.ts's shutdown test as a separate Node process (plain Node, like
// `npm run db:check`): opens the engine's pool, starts a slow query, and prints
// "started". The test then sends SIGTERM. The first query must finish, a
// second one must still run, and the pool must close by itself, letting the
// process end with code 0 (nothing here calls process.exit).
//
// Usage: node --conditions=react-server tests/integration/_shutdown-child.ts <engine>

export {}

type Db = {
  ping(): Promise<void>
  query(sql: string): Promise<unknown[]>
}

const SLEEP: Record<string, string> = {
  postgres: "SELECT 1 AS ok FROM pg_sleep(1.5)",
  mysql: "SELECT 1 AS ok FROM (SELECT 1 AS one) AS t WHERE SLEEP(1.5) = 0",
  mssql: "WAITFOR DELAY '00:00:01.500'; SELECT 1 AS ok",
}

const engine = process.argv[2]
if (!engine || !(engine in SLEEP)) {
  console.error(`unknown engine: ${engine}`)
  process.exitCode = 2
} else {
  const db = (await import(`../../lib/db/${engine}.ts`)) as Db
  // Connect first: SQL Server registers its shutdown handlers once connected.
  await db.ping()
  const first = db.query(SLEEP[engine])
  console.log("started")
  await first
  console.log("first query ok")
  // By now SIGTERM has arrived: this must still run on the open pool.
  await db.query("SELECT 2 AS ok")
  console.log("second query ok")
}
