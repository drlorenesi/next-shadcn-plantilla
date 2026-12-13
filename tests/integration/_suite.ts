// The checks every database module must pass against a real server. Each
// engine's test file describes its SQL (a Dialect) and calls runSuite(). The
// unit tests in tests/db prove our configuration with mocked drivers; these
// prove what the drivers and servers actually do with it.

import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import type { DbErrorKind, ExecuteResult } from "@/lib/db/db-types"

type Row = Record<string, unknown>
type Params = readonly unknown[]

/** What the suite uses from a lib/db module (each has the same exports). */
export type DbModule = {
  query(sql: string, params?: Params): Promise<Row[]>
  execute(sql: string, params?: Params): Promise<ExecuteResult>
  transaction<T>(
    fn: (tx: {
      query(sql: string, params?: Params): Promise<Row[]>
      execute(sql: string, params?: Params): Promise<ExecuteResult>
    }) => Promise<T>
  ): Promise<T>
  dbErrorKind(err: unknown): DbErrorKind | null
  ping(): Promise<void>
}

export type Dialect = {
  name: "postgres" | "mysql" | "mssql"
  /** The module's variables, read from TEST_<name> (tests/integration/docker.env). */
  envKeys: string[]
  /** Pool size and query time limit for the run: small, so limits are reachable. */
  poolMaxKey: string
  timeoutKey: string
  load(): Promise<DbModule>
  /** Positional placeholder i (0-based). */
  p(i: number): string
  /** Creates plantilla_it_parent (code PK, name UNIQUE) and plantilla_it_child (FK). */
  createTables: string[]
  dropTables: string[]
  /** A statement that takes `seconds` and returns one row. */
  sleep(seconds: number): string
  /** A SELECT that runs far past the run's time limit (TIMEOUT_MS). */
  runaway: string
  /** SELECT 9223372036854775807 as BIGINT AS v. */
  bigint: string
  /** SELECT a DATE 2026-11-01 AS d and a naive TIMESTAMP 2026-11-01 08:30 AS t. */
  dates: string
  /** Turns the driver's DATE value into "YYYY-MM-DD" (identity except SQL Server). */
  readDate(value: unknown): string
  /** A date-and-time column type without a time zone, to millisecond precision. */
  timestampType: string
  /** A SELECT of the session's time zone as column tz, when the engine has one. */
  sessionTimeZone?: { sql: string; utc: string }
  /** Count of sessions whose application name is p(0). Returns column n. */
  countSessions: string
  /** Kills every session with this application name except the one doing it. */
  killOtherSessions(db: DbModule, appName: string): Promise<void>
  /** SQL Server's plain reads block on another transaction's uncommitted rows. */
  readsBlockOnUncommitted: boolean
}

const RUN_TAG = Date.now().toString(36)

/** Copies TEST_X into X for the engine's variables, plus the run's limits. */
export function configure(d: Dialect, timeoutMs: number, poolMax: number) {
  for (const key of d.envKeys) {
    const value = process.env[`TEST_${key}`]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  process.env[d.poolMaxKey] = String(poolMax)
  process.env[d.timeoutKey] = String(timeoutMs)
}

export function isConfigured(d: Dialect): boolean {
  return process.env[`TEST_${d.envKeys[0]}`] !== undefined
}

/** The pool's application name: lib/db/db-types.ts's connectionAppName(). */
async function appName(
  nodeEnv: string | undefined = process.env.NODE_ENV
): Promise<string> {
  const { DB_APP_NAME } = await import("@/lib/db/db-types")
  return `${DB_APP_NAME}-${nodeEnv ?? "unknown"}`
}

async function errorOf(
  promise: Promise<unknown>,
  label = "the statement"
): Promise<unknown> {
  try {
    await promise
  } catch (err) {
    return err
  }
  throw new Error(`expected ${label} to fail`)
}

const TIMEOUT_MS = 2_000
const POOL_MAX = 5

export function runSuite(d: Dialect) {
  describe.skipIf(!isConfigured(d))(`${d.name} against a real server`, () => {
    let db: DbModule
    const P = d.p

    beforeAll(async () => {
      configure(d, TIMEOUT_MS, POOL_MAX)
      db = await d.load()
      for (const sql of d.dropTables) await db.execute(sql)
      for (const sql of d.createTables) await db.execute(sql)
    })

    afterAll(async () => {
      for (const sql of d.dropTables) await db?.execute(sql).catch(() => {})
    })

    it("answers ping()", async () => {
      await db.ping()
    })

    describe("parameters", () => {
      it("sends an injection attempt as data", async () => {
        const evil = `x'); DROP TABLE plantilla_it_parent; --`
        await db.execute(
          `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
          [`INJ-${RUN_TAG}`, evil]
        )
        const rows = await db.query(
          `SELECT name FROM plantilla_it_parent WHERE code = ${P(0)}`,
          [`INJ-${RUN_TAG}`]
        )
        expect(rows).toEqual([{ name: evil }])
      })

      it("keeps accents and emoji intact", async () => {
        const text = "Ñandú café 🦤 añejo"
        const [row] = await db.query(`SELECT ${P(0)} AS t`, [text])
        expect(row.t).toBe(text)
      })

      it("refuses undefined before the server sees it", async () => {
        await expect(
          db.query(`SELECT ${P(0)} AS t`, [undefined])
        ).rejects.toThrow(/parameter 0 is undefined/)
      })
    })

    describe("types", () => {
      it("returns BIGINT as an exact string", async () => {
        const [row] = await db.query(d.bigint)
        expect(row.v).toBe("9223372036854775807")
      })

      it("reads dates the same in any machine time zone", async () => {
        const before = process.env.TZ
        try {
          for (const tz of ["UTC", "America/Guatemala", "Asia/Tokyo"]) {
            process.env.TZ = tz
            const [row] = await db.query(d.dates)
            expect(d.readDate(row.d), tz).toBe("2026-11-01")
            expect((row.t as Date).toISOString(), tz).toBe(
              "2026-11-01T08:30:00.000Z"
            )
          }
        } finally {
          if (before === undefined) delete process.env.TZ
          else process.env.TZ = before
        }
      })

      it("writes a Date and reads back the same instant in any machine time zone", async () => {
        const at = new Date("2026-11-01T15:45:30.120Z")
        const before = process.env.TZ
        await db.execute("DROP TABLE IF EXISTS plantilla_it_times")
        await db.execute(
          `CREATE TABLE plantilla_it_times (id INT PRIMARY KEY, t ${d.timestampType} NOT NULL)`
        )
        try {
          for (const tz of ["UTC", "America/Guatemala", "Asia/Tokyo"]) {
            process.env.TZ = tz
            await db.execute("DELETE FROM plantilla_it_times")
            await db.execute(
              `INSERT INTO plantilla_it_times (id, t) VALUES (1, ${P(0)})`,
              [at]
            )
            const [row] = await db.query(
              "SELECT t FROM plantilla_it_times WHERE id = 1"
            )
            expect((row.t as Date).toISOString(), tz).toBe(at.toISOString())
          }
        } finally {
          if (before === undefined) delete process.env.TZ
          else process.env.TZ = before
          await db.execute("DROP TABLE IF EXISTS plantilla_it_times")
        }
      })

      it.skipIf(!d.sessionTimeZone)(
        "runs every session's clock in UTC",
        async () => {
          const [row] = await db.query(d.sessionTimeZone!.sql)
          expect(row.tz).toBe(d.sessionTimeZone!.utc)
        }
      )
    })

    describe("writes", () => {
      it("execute() reports how many rows changed", async () => {
        const insert = await db.execute(
          `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)}), (${P(2)}, ${P(3)})`,
          ["W-1", "Uno", "W-2", "Dos"]
        )
        expect(insert.affectedRows).toBe(2)

        const none = await db.execute(
          `UPDATE plantilla_it_parent SET name = ${P(0)} WHERE code = ${P(1)}`,
          ["Nadie", "NO-EXISTE"]
        )
        expect(none.affectedRows).toBe(0)

        const one = await db.execute(
          `DELETE FROM plantilla_it_parent WHERE code = ${P(0)}`,
          ["W-2"]
        )
        expect(one.affectedRows).toBe(1)
      })

      it("reports a duplicate as 'unique'", async () => {
        await db.execute(
          `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
          ["U-1", "Único"]
        )
        const err = await errorOf(
          db.execute(
            `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
            ["U-2", "Único"]
          )
        )
        expect(db.dbErrorKind(err)).toBe("unique")
      })

      it("reports a missing or still-referenced parent as 'foreign-key'", async () => {
        const orphan = await errorOf(
          db.execute(
            `INSERT INTO plantilla_it_child (id, parent_code) VALUES (${P(0)}, ${P(1)})`,
            [1, "NO-EXISTE"]
          )
        )
        expect(db.dbErrorKind(orphan)).toBe("foreign-key")

        await db.execute(
          `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
          ["F-1", "Con hijos"]
        )
        await db.execute(
          `INSERT INTO plantilla_it_child (id, parent_code) VALUES (${P(0)}, ${P(1)})`,
          [2, "F-1"]
        )
        const inUse = await errorOf(
          db.execute(`DELETE FROM plantilla_it_parent WHERE code = ${P(0)}`, [
            "F-1",
          ])
        )
        expect(db.dbErrorKind(inUse)).toBe("foreign-key")
      })
    })

    describe("transactions", () => {
      const count = async (code: string) =>
        Number(
          (
            await db.query(
              `SELECT COUNT(*) AS n FROM plantilla_it_parent WHERE code = ${P(0)}`,
              [code]
            )
          )[0].n
        )

      it("commits when the callback returns", async () => {
        await db.transaction(async (tx) => {
          await tx.execute(
            `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
            ["T-OK", "Confirmado"]
          )
        })
        expect(await count("T-OK")).toBe(1)
      })

      it("rolls back everything when the callback throws", async () => {
        const err = await errorOf(
          db.transaction(async (tx) => {
            await tx.execute(
              `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
              ["T-NO", "Deshecho"]
            )
            throw new Error("on purpose")
          })
        )
        expect((err as Error).message).toBe("on purpose")
        expect(await count("T-NO")).toBe(0)
      })

      it("rolls back when a statement fails, and the pool keeps working", async () => {
        const err = await errorOf(
          db.transaction(async (tx) => {
            await tx.execute(
              `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
              ["T-DUP", "Duplicado"]
            )
            await tx.execute(
              `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
              ["T-DUP", "Otra vez"]
            )
          })
        )
        expect(db.dbErrorKind(err)).toBe("unique")
        expect(await count("T-DUP")).toBe(0)
        await db.ping()
      })

      it.skipIf(d.readsBlockOnUncommitted)(
        "keeps uncommitted rows invisible to other connections",
        async () => {
          await db.transaction(async (tx) => {
            await tx.execute(
              `INSERT INTO plantilla_it_parent (code, name) VALUES (${P(0)}, ${P(1)})`,
              ["T-ISO", "Aislado"]
            )
            expect(await count("T-ISO")).toBe(0) // another connection
            const mine = await tx.query(
              `SELECT COUNT(*) AS n FROM plantilla_it_parent WHERE code = ${P(0)}`,
              ["T-ISO"]
            )
            expect(Number(mine[0].n)).toBe(1)
          })
          expect(await count("T-ISO")).toBe(1)
        }
      )
    })

    describe("time limits", () => {
      it("stops a query past the limit as 'timeout', then serves the next one", async () => {
        const started = Date.now()
        const err = await errorOf(
          db.query(d.runaway),
          `${d.name}'s runaway query`
        )
        expect(db.dbErrorKind(err), String(err)).toBe("timeout")
        expect(Date.now() - started).toBeLessThan(TIMEOUT_MS + 2_500)
        await db.ping()
      })
    })

    describe("pool", () => {
      it("reports a pool with every connection taken as 'timeout', then recovers", async () => {
        // Hold every connection in an open transaction (no query running, so
        // the query time limit doesn't end it), then ask for one more.
        let release!: () => void
        const gate = new Promise<void>((resolve) => (release = resolve))
        const holders = Array.from({ length: POOL_MAX }, () =>
          db.transaction(async (tx) => {
            await tx.query("SELECT 1 AS ok")
            await gate
          })
        )
        try {
          await new Promise((resolve) => setTimeout(resolve, 1_000))
          const err = await errorOf(
            db.query("SELECT 1 AS ok"),
            "a query on a full pool"
          )
          expect(db.dbErrorKind(err), String(err)).toBe("timeout")
        } finally {
          release()
          await Promise.all(holders)
        }
        expect(await db.query("SELECT 1 AS ok")).toHaveLength(1)
      })

      it("queues 50 concurrent queries on a pool of 5", async () => {
        const results = await Promise.all(
          Array.from({ length: 50 }, (_, i) =>
            db.query(`SELECT ${P(0)} AS n`, [i])
          )
        )
        expect(results.map((r) => Number(r[0].n))).toEqual(
          Array.from({ length: 50 }, (_, i) => i)
        )
      })

      it("never opens more sessions than the pool's size", async () => {
        await Promise.all(
          Array.from({ length: 20 }, () => db.query(d.sleep(0.2)))
        )
        const [row] = await db.query(d.countSessions, [await appName()])
        const n = Number(row.n)
        expect(n).toBeGreaterThan(0)
        expect(n).toBeLessThanOrEqual(POOL_MAX)
      })

      it("recovers when the server kills its sessions, without a restart", async () => {
        // Open several sessions, then have one of them kill all the others.
        await Promise.all(
          Array.from({ length: POOL_MAX }, () => db.query(d.sleep(0.2)))
        )
        await d.killOtherSessions(db, await appName())

        // Dead connections may fail a first attempt; a later round must not.
        let failures: unknown[] = []
        for (let round = 0; round < 3; round++) {
          const settled = await Promise.allSettled(
            Array.from({ length: POOL_MAX * 2 }, () => db.ping())
          )
          failures = settled
            .filter((s) => s.status === "rejected")
            .map((s) => (s as PromiseRejectedResult).reason)
          if (!failures.length) break
        }
        expect(failures.map(String)).toEqual([])
      })
    })

    describe("shutdown", () => {
      it("finishes in-flight work on SIGTERM, then closes every session", async () => {
        const nodeEnv = `shutdown${RUN_TAG}`
        const child = spawn(
          process.execPath,
          [
            "--conditions=react-server",
            fileURLToPath(new URL("./_shutdown-child.ts", import.meta.url)),
            d.name,
          ],
          {
            // Its own environment name, so its sessions are counted apart.
            env: {
              ...process.env,
              NODE_ENV: nodeEnv,
            } as unknown as NodeJS.ProcessEnv,
            stdio: ["ignore", "pipe", "pipe"],
          }
        )
        let out = ""
        child.stdout.on("data", (b: Buffer) => (out += b.toString()))
        child.stderr.on("data", (b: Buffer) => (out += b.toString()))
        const exited = new Promise<number | null>((resolve) =>
          child.on("exit", (code) => resolve(code))
        )

        // The child prints "started" once its first query is running.
        await expect
          .poll(() => out, { timeout: 30_000, interval: 50 })
          .toContain("started")
        child.kill("SIGTERM")

        expect(await exited, out).toBe(0)
        // Its second query ran after the signal, before the pool closed.
        expect(out).toContain("second query ok")
        expect(out).toContain("pool closed")

        const name = await appName(nodeEnv)
        await expect
          .poll(
            async () => Number((await db.query(d.countSessions, [name]))[0].n),
            { timeout: 10_000, interval: 250 }
          )
          .toBe(0)
      })
    })
  })
}
