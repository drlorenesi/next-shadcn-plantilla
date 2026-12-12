import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { parseEnv } from "node:util"
import { defineConfig } from "vitest/config"

// The integration tests' servers: tests/integration/docker.env, unless the
// shell sets the same TEST_* variables (another server, or CI).
const integrationEnv = {
  ...parseEnv(
    readFileSync(
      new URL("./tests/integration/docker.env", import.meta.url),
      "utf8"
    )
  ),
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.startsWith("TEST_"))
  ),
} as Record<string, string>

export default defineConfig({
  resolve: {
    alias: [
      // `@/` = the project root, as in tsconfig.json.
      {
        find: /^@\//,
        replacement: fileURLToPath(new URL("./", import.meta.url)),
      },
      // lib/db/* import "server-only", which throws outside React's server
      // condition. Tests run on plain Node, so map it to the package's no-op.
      {
        find: /^server-only$/,
        replacement: fileURLToPath(
          new URL("./node_modules/server-only/empty.js", import.meta.url)
        ),
      },
    ],
  },
  test: {
    environment: "node",
    // Undo vi.spyOn / vi.stubEnv / vi.stubGlobal after every test.
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    projects: [
      // `npm test`: drivers mocked, no database needed.
      {
        extends: true,
        test: { name: "unit", include: ["tests/db/**/*.test.ts"] },
      },
      // `npm run test:db`: against real servers (docker-compose.db.yml, or CI's
      // services). An engine whose variables aren't set is skipped.
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          env: integrationEnv,
          testTimeout: 60_000,
          hookTimeout: 120_000,
          // Each file owns its engine's tables and session counts.
          fileParallelism: false,
        },
      },
    ],
  },
})
