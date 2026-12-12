#!/usr/bin/env node
// Checks the database modules inside a real production server: builds a copy
// of this project with a probe route, runs `next start`, and drives it over
// HTTP. tests/integration proves the modules on plain Node; this proves them
// under Next's bundling, request handling and shutdown.
//
// For each engine with TEST_* settings (tests/integration/docker.env, or the
// same variables in the shell):
//   1. the probe route answers through the pool;
//   2. 200 concurrent requests on a pool of 10 all succeed (they queue);
//   3. with --docker: the database is stopped, the route fails within its time
//      limit while /api/health stays up, and it recovers once the database is
//      back, without restarting the app (uses docker-compose.db.yml);
//   4. SIGTERM while a request runs a 3 s query and then a second one: the
//      request still answers 200, then the server exits.
//
// Usage: npm run db:up && node scripts/check-next-db.mjs [--docker] [--keep]

import { execFileSync, spawn } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseEnv } from "node:util"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const args = new Set(process.argv.slice(2))
// One port per engine, so a server still shutting down can't answer for the next.
const FIRST_PORT = 3199
let port = FIRST_PORT
const base = () => `http://127.0.0.1:${port}`
const servers = new Set()
const QUERY_TIMEOUT_MS = 5_000

const ENGINES = {
  postgres: {
    file: "lib/db/postgres.ts",
    service: "postgres",
    keys: [
      "DATABASE_URL",
      "POSTGRES_SSL",
      "POSTGRES_SSL_CA",
      "POSTGRES_SSL_INSECURE",
    ],
    poolMax: "POSTGRES_POOL_MAX",
    timeout: "POSTGRES_QUERY_TIMEOUT_MS",
    sleep: "`SELECT 1 AS ok FROM pg_sleep(${s})`",
  },
  mysql: {
    file: "lib/db/mysql.ts",
    service: "mysql",
    keys: [
      "MYSQL_HOST",
      "MYSQL_PORT",
      "MYSQL_DATABASE",
      "MYSQL_USER",
      "MYSQL_PASSWORD",
      "MYSQL_SSL",
      "MYSQL_SSL_CA",
      "MYSQL_SSL_INSECURE",
    ],
    poolMax: "MYSQL_POOL_MAX",
    timeout: "MYSQL_QUERY_TIMEOUT_MS",
    sleep: "`SELECT 1 AS ok FROM (SELECT 1 AS one) AS t WHERE SLEEP(${s}) = 0`",
  },
  mssql: {
    file: "lib/db/mssql.ts",
    service: "mssql",
    keys: [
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
    poolMax: "MSSQL_POOL_MAX",
    timeout: "MSSQL_QUERY_TIMEOUT_MS",
    sleep:
      "`WAITFOR DELAY '00:00:${String(Math.floor(s)).padStart(2, '0')}.${String(Math.round((s % 1) * 1000)).padStart(3, '0')}'; SELECT 1 AS ok`",
  },
}

// ── Settings ───────────────────────────────────────────────────────────────

const envFile = path.join(root, "tests/integration/docker.env")
const testEnv = {
  ...(fs.existsSync(envFile) ? parseEnv(fs.readFileSync(envFile, "utf8")) : {}),
  ...Object.fromEntries(
    Object.entries(process.env).filter(([k]) => k.startsWith("TEST_"))
  ),
}

const engines = Object.entries(ENGINES).filter(
  ([, e]) =>
    fs.existsSync(path.join(root, e.file)) &&
    testEnv[`TEST_${e.keys[0]}`] !== undefined
)
if (!engines.length) {
  console.error("No database module with TEST_* settings to check.")
  process.exit(1)
}

/** The app's environment: each engine's TEST_X as X, plus the run's limits. */
function appEnv() {
  const env = { ...process.env, NODE_ENV: "production" }
  for (const [, e] of engines) {
    for (const key of e.keys) {
      if (testEnv[`TEST_${key}`] !== undefined)
        env[key] = testEnv[`TEST_${key}`]
      else delete env[key]
    }
    env[e.poolMax] = "10"
    env[e.timeout] = String(QUERY_TIMEOUT_MS)
  }
  return env
}

// ── The copy ───────────────────────────────────────────────────────────────

function run(cmd, cmdArgs, cwd) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(" ")}`)
  execFileSync(cmd, cmdArgs, { cwd, stdio: "inherit" })
}

function copyWorkingTree(target) {
  const files = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root }
  )
    .toString()
    .split("\0")
    .filter(Boolean)
  for (const rel of files) {
    const src = path.join(root, rel)
    let stat
    try {
      stat = fs.lstatSync(src)
    } catch {
      continue
    }
    const dest = path.join(target, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    if (stat.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(src), dest)
    else fs.copyFileSync(src, dest)
  }
}

function probeRoute() {
  const loaders = engines
    .map(([name]) => `  ${name}: () => import("@/lib/db/${name}"),`)
    .join("\n")
  const sleeps = engines
    .map(([name, e]) => `  ${name}: (s: number) => ${e.sleep},`)
    .join("\n")
  return `// Written by scripts/check-next-db.mjs in a temporary copy. Not part of the app.
import { type NextRequest } from "next/server"

export const dynamic = "force-dynamic"

type Db = {
  query(sql: string): Promise<unknown[]>
  dbErrorKind(err: unknown): string | null
}

const LOAD: Record<string, () => Promise<unknown>> = {
${loaders}
}

const SLEEP: Record<string, (s: number) => string> = {
${sleeps}
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const engine = q.get("engine") ?? ""
  if (!(engine in LOAD)) return Response.json({ error: "engine" }, { status: 400 })
  const db = (await LOAD[engine]()) as Db
  try {
    const first = await db.query(SLEEP[engine](Number(q.get("sleep") ?? 0)))
    const second = q.has("second") ? await db.query("SELECT 2 AS ok") : null
    return Response.json({ first: first.length, second: second?.length ?? null })
  } catch (err) {
    return Response.json(
      { error: String(err), kind: db.dbErrorKind(err) },
      { status: 503 }
    )
  }
}
`
}

// ── The server ─────────────────────────────────────────────────────────────

function startServer(cwd) {
  const child = spawn(
    process.execPath,
    [
      path.join(cwd, "node_modules/next/dist/bin/next"),
      "start",
      "-p",
      String(port),
    ],
    { cwd, env: appEnv(), stdio: ["ignore", "pipe", "pipe"] }
  )
  let log = ""
  child.stdout.on("data", (b) => (log += b))
  child.stderr.on("data", (b) => (log += b))
  servers.add(child)
  const exited = new Promise((resolve) =>
    child.on("exit", (code) => {
      servers.delete(child)
      resolve(code)
    })
  )
  return { child, exited, log: () => log }
}

async function waitFor(check, { timeout, label }) {
  const started = Date.now()
  let last
  while (Date.now() - started < timeout) {
    try {
      if (await check()) return
    } catch (err) {
      last = err
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`timed out waiting for ${label}${last ? `: ${last}` : ""}`)
}

// A fresh connection per request (agent: false), not fetch's keep-alive pool:
// compose() blocks this process while a container stops (SQL Server takes
// ~10 s), next start closes the idle socket meanwhile (5 s keep-alive), and
// fetch then reused the dead socket and failed with "fetch failed".
function get(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${base()}${pathname}`, { agent: false }, (res) => {
      let text = ""
      res.setEncoding("utf8")
      res.on("data", (chunk) => (text += chunk))
      res.on("end", () => {
        let body = null
        try {
          body = JSON.parse(text)
        } catch {}
        resolve({ status: res.statusCode, body })
      })
      res.on("error", reject)
    })
    req.on("error", reject)
  })
}

const results = []
async function check(name, fn) {
  const started = Date.now()
  try {
    const note = await fn()
    results.push({ ok: true })
    console.log(
      `  ✔ ${name} (${Date.now() - started} ms)${note ? ` — ${note}` : ""}`
    )
  } catch (err) {
    results.push({ ok: false })
    console.log(
      `  ✘ ${name}\n      ${err instanceof Error ? `${err.message}${err.cause ? ` (${err.cause.code ?? err.cause})` : ""}${err.code ? ` (${err.code})` : ""}` : err}`
    )
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message)
}

function compose(...composeArgs) {
  execFileSync(
    "docker",
    ["compose", "-f", path.join(root, "docker-compose.db.yml"), ...composeArgs],
    { stdio: "inherit" }
  )
}

// ── Run ────────────────────────────────────────────────────────────────────

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "check-next-db-"))
const target = path.join(tmp, "app")
console.log(`Production build of a copy in ${target}`)
copyWorkingTree(target)
fs.mkdirSync(path.join(target, "app/api/probe-db"), { recursive: true })
fs.writeFileSync(path.join(target, "app/api/probe-db/route.ts"), probeRoute())

let failed = false
try {
  run("npm", ["ci", "--no-audit", "--no-fund"], target)
  run("npx", ["next", "build"], target)

  for (const [index, [name, e]] of engines.entries()) {
    console.log(`\n${name}`)
    port = FIRST_PORT + index
    const taken = await get("/api/health").then(
      () => true,
      () => false
    )
    if (taken) throw new Error(`port ${port} is already in use`)
    let server = startServer(target)
    await waitFor(
      async () => {
        if (server.child.exitCode !== null) {
          throw new Error(`next start exited:\n${server.log()}`)
        }
        return (await get("/api/health")).status === 200
      },
      { timeout: 30_000, label: "next start" }
    )

    await check("the probe route answers through the pool", async () => {
      const r = await get(`/api/probe-db?engine=${name}`)
      expect(r.status === 200, `status ${r.status}: ${JSON.stringify(r.body)}`)
    })

    await check(
      "200 concurrent requests on a pool of 10 all succeed",
      async () => {
        const all = await Promise.all(
          Array.from({ length: 200 }, () =>
            get(`/api/probe-db?engine=${name}&sleep=0.05`).catch((err) => ({
              status: "no response",
              body: String(err.code ?? err.cause?.code ?? err.cause ?? err),
            }))
          )
        )
        const bad = all.filter((r) => r.status !== 200)
        expect(
          !bad.length,
          `${bad.length} failed, first: ${JSON.stringify(bad[0]?.body)}`
        )
      }
    )

    if (args.has("--docker")) {
      await check(
        "database down: the route fails in time, health stays up, then recovers",
        async () => {
          compose("stop", e.service)
          try {
            const started = Date.now()
            const r = await get(`/api/probe-db?engine=${name}`)
            const ms = Date.now() - started
            expect(
              r.status === 503,
              `status ${r.status} while the database was down`
            )
            // Connect timeouts are 10 s; the acquire timeout is the module's own.
            expect(ms < 20_000, `took ${ms} ms to fail`)
            const health = await get("/api/health")
            expect(
              health.status === 200,
              `/api/health answered ${health.status}`
            )
          } finally {
            compose("up", "-d", "--wait", e.service)
          }
          await waitFor(
            async () =>
              (await get(`/api/probe-db?engine=${name}`)).status === 200,
            { timeout: 60_000, label: "the route to recover" }
          )
          return "recovered with no restart"
        }
      )
    }

    await check(
      "SIGTERM mid-request: both queries finish, then the server exits",
      async () => {
        const pending = get(`/api/probe-db?engine=${name}&sleep=3&second=1`)
        await new Promise((r) => setTimeout(r, 750))
        server.child.kill("SIGTERM")
        const r = await pending
        expect(
          r.status === 200 && r.body?.second === 1,
          `status ${r.status}: ${JSON.stringify(r.body)}`
        )
        const code = await Promise.race([
          server.exited,
          new Promise((resolve) =>
            setTimeout(() => resolve("still running"), 15_000)
          ),
        ])
        expect(code === 143, `exit: ${code}`)
      }
    )

    if (server.child.exitCode === null) server.child.kill("SIGKILL")
    await server.exited
    if (results.some((r) => !r.ok)) {
      console.log(`\n--- next start log (${name}) ---\n${server.log()}`)
    }
    server = undefined
  }
  failed = results.some((r) => !r.ok)
} catch (err) {
  console.error(err)
  failed = true
} finally {
  // Never leave a server behind, whatever failed.
  for (const child of servers) child.kill("SIGKILL")
}

if (failed || args.has("--keep")) {
  console.log(`\nThe copy is kept in ${target}`)
} else {
  fs.rmSync(tmp, { recursive: true, force: true })
}
console.log(failed ? "\nCheck failed" : "\nAll checks passed")
process.exit(failed ? 1 : 0)
