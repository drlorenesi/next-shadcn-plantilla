import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"

// The integration tests' servers: tests/integration/docker.env, unless the
// shell sets the same TEST_* variables (another server, or CI).
export const integrationEnv = {
  ...parseEnv(readFileSync(new URL("./docker.env", import.meta.url), "utf8")),
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.startsWith("TEST_"))
  ),
} as Record<string, string>
