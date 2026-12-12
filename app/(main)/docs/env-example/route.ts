import { readFile } from "node:fs/promises"
import path from "node:path"

// Serves the repo's .env.example as a download, for /docs/bases-de-datos and
// /docs/instalacion. Generated at build time (`next build` lists it as ○), so
// the deployed site never reads the file at runtime and the download always
// matches the template version it was built from.
export const dynamic = "force-static"

// make-plain.mjs's `# feature:…-start/-end` lines mean nothing outside the
// template, so the download leaves them out.
const FEATURE_MARKER = /^\s*#\s*feature:\S+-(?:start|end)\s*$/

export async function GET() {
  const text = await readFile(path.join(process.cwd(), ".env.example"), "utf8")
  const body = text
    .split("\n")
    .filter((line) => !FEATURE_MARKER.test(line))
    .join("\n")
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Browsers may drop the leading dot when saving; the docs say to rename.
      "Content-Disposition": 'attachment; filename=".env.example"',
    },
  })
}
