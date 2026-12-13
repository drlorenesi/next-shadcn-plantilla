import net from "node:net"

import { integrationEnv as env } from "./_env.ts"

// Vitest's globalSetup for `npm run test:db`: before any test, check that
// something answers on each configured server's port. Without this, a missing
// server shows up as one connection error per file with no hint of why.

type Target = { name: string; host: string; port: number }

function targets(): Target[] {
  const list: Target[] = []
  if (env.TEST_DATABASE_URL) {
    const url = new URL(env.TEST_DATABASE_URL)
    list.push({
      name: "PostgreSQL",
      host: url.hostname,
      port: Number(url.port || 5432),
    })
  }
  if (env.TEST_MYSQL_HOST) {
    list.push({
      name: "MySQL",
      host: env.TEST_MYSQL_HOST,
      port: Number(env.TEST_MYSQL_PORT || 3306),
    })
  }
  // A named instance's port is looked up at connect time: nothing to check.
  if (env.TEST_MSSQL_HOST && !env.TEST_MSSQL_INSTANCE) {
    list.push({
      name: "SQL Server",
      host: env.TEST_MSSQL_HOST,
      port: Number(env.TEST_MSSQL_PORT || 1433),
    })
  }
  return list
}

function answers({ host, port }: Target, timeoutMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port })
    const done = (ok: boolean) => {
      socket.destroy()
      resolve(ok)
    }
    socket.setTimeout(timeoutMs, () => done(false))
    socket.once("connect", () => done(true))
    socket.once("error", () => done(false))
  })
}

export default async function checkServers() {
  const all = targets()
  const down = (
    await Promise.all(all.map(async (t) => ((await answers(t)) ? null : t)))
  ).filter((t): t is Target => t !== null)
  if (!down.length) return

  const local = down.every((t) => ["127.0.0.1", "localhost"].includes(t.host))
  const lines = [
    "",
    `The test databases aren't running. Nothing answers on:`,
    ...down.map((t) => `  - ${t.name} at ${t.host}:${t.port}`),
    "",
    ...(local
      ? [
          "These tests use throwaway databases that Docker runs on this machine,",
          "never the ones in .env.local. Start them, run the tests, stop them:",
          "",
          "  npm run db:up      (needs Docker; the first start downloads the images)",
          "  npm run test:db",
          "  npm run db:down",
          "",
          "Without Docker, CI's db-integration job runs these tests on every push,",
          "and `npm run db:check` checks the databases in .env.local.",
        ]
      : [
          "Check the TEST_* variables set in the shell, and that the server is up",
          "and reachable from this machine.",
        ]),
    "",
  ]
  console.error(lines.join("\n"))
  // Exit instead of throwing: a thrown error comes out as Vitest's "unhandled
  // error" banner and a stack trace, which bury the message. Exit code 1 still
  // fails the run (and CI).
  process.exit(1)
}
