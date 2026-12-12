#!/usr/bin/env node
// Turns a fresh copy of the template into a plain project: the site shell, the
// auth pages, /contacto, the health check, the PWA files and every base
// component, without the demo, the gallery or the docs. See "Plain projects" in
// AGENTS.md.
//
//   node scripts/make-plain.mjs [--name "Mi app"] [--description "…"] [--keep-license]
//   node scripts/make-plain.mjs --check [--keep]
//
// The first form runs in the new project's folder and deletes itself when done.
// --check runs it on a temporary copy of this repo, then installs, type-checks,
// lints and builds there, so the template can verify it before a release.

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const TEMPLATE_REPO = "https://github.com/drlorenesi/next-shadcn-plantilla"
const SHOWCASE_URL = "https://next-shadcn-plantilla.vercel.app"
const TEMPLATE_PACKAGE_NAME = "next-shadcn-plantilla"

// Template-only paths. Base code must not import any of them (AGENTS.md, "Base
// vs demo"); --check fails if it does.
const DELETE = [
  // Demo: the fictional store.
  "app/(main)/reportes",
  "app/(main)/catalogos",
  "data",
  "lib/reports",
  "lib/pricing.ts",
  "lib/catalog.ts",
  "components/report-page.tsx",
  "components/report-filters.tsx",
  "components/report-summary.tsx",
  "components/report-skeleton.tsx",
  "components/report-chart",
  "components/year-nav.tsx",
  "components/product-combobox.tsx",
  // Showcase: the template's own pages. The plain home page links to them.
  "app/(main)/bloques",
  "app/(main)/docs",
  "app/(main)/prueba-error",
  "app/(main)/_home",
  "public/screenshots",
  "TODOS.md",
  // This tool, and the template's release workflow (it runs this tool; the
  // overlay replaces ci.yml with a plain one).
  "scaffold",
  "scripts/make-plain.mjs",
  ".github/workflows/release.yml",
  // Commit-message instructions for VS Code, kept for the release notes.
  ".vscode",
  // Generated: create-next-app writes route types for every template page
  // into .next/types/, which would fail `npm run typecheck` once those pages
  // are gone. `next dev`, `next build` and `next typegen` regenerate them.
  ".next",
  "tsconfig.tsbuildinfo",
]

// Routes that no longer exist in a plain project. A link to one is an error.
const DELETED_ROUTES = [
  "/reportes",
  "/catalogos",
  "/bloques",
  "/docs",
  "/prueba-error",
]

const MARKED_EXTENSIONS = new Set([".md", ".ts", ".tsx", ".mjs", ".js", ".css"])
const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  ".agents",
  ".claude",
  ".vercel",
])

const MARKERS = {
  md: {
    start: /^\s*<!-- plain:remove-start -->\s*$/,
    end: /^\s*<!-- plain:remove-end -->\s*$/,
    addStart: /^\s*<!-- plain:add\s*$/,
    addEnd: /^\s*-->\s*$/,
  },
  code: {
    start: /^\s*\/\/ plain:remove-start\s*$/,
    end: /^\s*\/\/ plain:remove-end\s*$/,
  },
}

function parseArgs(argv) {
  const args = { name: null, description: null, keepLicense: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--name") args.name = argv[++i]
    else if (arg === "--description") args.description = argv[++i]
    else if (arg === "--keep-license") args.keepLicense = true
    else if (arg === "--check") args.check = true
    else if (arg === "--keep") args.keep = true
    else if (arg === "--help" || arg === "-h") args.help = true
    else fail(`Unknown option: ${arg}`)
    if (
      (arg === "--name" || arg === "--description") &&
      (argv[i] === undefined || argv[i].startsWith("--"))
    ) {
      fail(`${arg} needs a value.`)
    }
  }
  return args
}

function fail(message) {
  console.error(`make-plain: ${message}`)
  process.exit(1)
}

function walk(dir, root, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name))
        walk(path.join(dir, entry.name), root, out)
    } else if (entry.isFile()) {
      out.push(path.relative(root, path.join(dir, entry.name)))
    }
  }
  return out
}

/** Applies the plain:remove and plain:add markers. Returns null if unchanged. */
function applyMarkers(text, file) {
  if (!text.includes("plain:")) return null
  const kind = file.endsWith(".md") ? "md" : "code"
  const m = MARKERS[kind]
  const lines = text.split("\n")
  const out = []
  let mode = null // "remove" | "add"
  let startLine = 0
  lines.forEach((line, i) => {
    if (mode === "remove") {
      if (m.end.test(line)) mode = null
      else if (m.start.test(line)) {
        fail(`${file}:${i + 1}: nested plain:remove-start`)
      }
      return
    }
    if (mode === "add") {
      if (m.addEnd.test(line)) mode = null
      else out.push(line)
      return
    }
    if (m.start.test(line)) {
      mode = "remove"
      startLine = i + 1
    } else if (m.end.test(line)) {
      fail(`${file}:${i + 1}: plain:remove-end without a start`)
    } else if (m.addStart?.test(line)) {
      mode = "add"
      startLine = i + 1
    } else {
      out.push(line)
    }
  })
  if (mode) fail(`${file}:${startLine}: plain:${mode} block is never closed`)
  let result = out.join("\n")
  if (kind === "md") result = result.replace(/\n{3,}/g, "\n\n").trimStart()
  if (result.includes("plain:")) {
    fail(`${file}: a plain: marker is left over (misspelled or inline?)`)
  }
  return result
}

function fillPlaceholders(text, values) {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) =>
    key in values ? values[key] : match
  )
}

function slugify(name) {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "app"
  )
}

function copyOverlay(from, to) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name)
    const dest = path.join(to, entry.name)
    if (entry.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true })
      copyOverlay(src, dest)
    } else {
      fs.copyFileSync(src, dest)
    }
  }
}

function originUrl(root) {
  try {
    return execFileSync("git", ["remote", "get-url", "origin"], {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim()
  } catch {
    return ""
  }
}

function makePlain(root, args) {
  if (!fs.existsSync(path.join(root, "scaffold/plain"))) {
    fail(
      `no scaffold/plain/ in ${root}: run this in a fresh copy of the template.`
    )
  }
  if (originUrl(root).includes(`/${TEMPLATE_PACKAGE_NAME}`)) {
    fail(
      "this is the template repo itself (its origin is the template). Run it in a new project, or use --check."
    )
  }

  const pkgPath = path.join(root, "package.json")
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"))
  const templateVersion = pkg.version
  const siteName = args.name ?? "Plantilla"
  const values = {
    name: siteName,
    templateVersion,
    templateRepo: TEMPLATE_REPO,
    showcaseUrl: SHOWCASE_URL,
  }

  // 1. Overlay first (it replaces files the markers pass would otherwise
  //    process), then delete the template-only paths, the overlay included.
  copyOverlay(path.join(root, "scaffold/plain"), root)
  const deleted = args.keepLicense ? DELETE : [...DELETE, "LICENSE"]
  for (const rel of deleted) {
    fs.rmSync(path.join(root, rel), { recursive: true, force: true })
  }
  const scriptsDir = path.join(root, "scripts")
  if (fs.existsSync(scriptsDir) && fs.readdirSync(scriptsDir).length === 0) {
    fs.rmdirSync(scriptsDir)
  }

  // 2. Markers and placeholders.
  const changed = []
  for (const rel of walk(root, root)) {
    if (!MARKED_EXTENSIONS.has(path.extname(rel))) continue
    const file = path.join(root, rel)
    const text = fs.readFileSync(file, "utf8")
    const marked = applyMarkers(text, rel)
    const filled = fillPlaceholders(marked ?? text, values)
    if (filled !== text) {
      fs.writeFileSync(file, filled)
      changed.push(rel)
    }
  }

  // 3. Name, description and package metadata.
  const sitePath = path.join(root, "lib/site.ts")
  let site = fs.readFileSync(sitePath, "utf8")
  if (args.name) {
    site = site.replace(/name: ".*?",/, `name: ${JSON.stringify(args.name)},`)
  }
  if (args.description) {
    site = site.replace(
      /description: ".*?",/,
      `description: ${JSON.stringify(args.description)},`
    )
  }
  fs.writeFileSync(sitePath, site)

  const packageName =
    pkg.name === TEMPLATE_PACKAGE_NAME
      ? slugify(args.name ?? path.basename(root))
      : pkg.name
  pkg.name = packageName
  pkg.version = "0.1.0"
  // The template's release scripts: the check calls this script, which is
  // gone, and each project picks its own release flow.
  delete pkg.scripts?.preversion
  delete pkg.scripts?.postversion
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n")
  const lockPath = path.join(root, "package-lock.json")
  if (fs.existsSync(lockPath)) {
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"))
    lock.name = packageName
    lock.version = "0.1.0"
    if (lock.packages?.[""]) {
      lock.packages[""].name = packageName
      lock.packages[""].version = "0.1.0"
    }
    fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n")
  }

  // 4. Leftovers: placeholders and links to deleted routes.
  const problems = []
  const routeLink = new RegExp(
    `(href[=:]\\s*\\{?["\`'](?:${DELETED_ROUTES.join("|")})(?:[/"\`'?#]))`
  )
  for (const rel of walk(root, root)) {
    if (rel.startsWith(".github") && /\.ya?ml$/.test(rel)) {
      const text = fs.readFileSync(path.join(root, rel), "utf8")
      if (text.includes("make-plain")) {
        problems.push(`${rel}: runs scripts/make-plain.mjs, which is gone`)
      }
      continue
    }
    if (!MARKED_EXTENSIONS.has(path.extname(rel))) continue
    const text = fs.readFileSync(path.join(root, rel), "utf8")
    if (/\{\{(name|templateVersion|templateRepo|showcaseUrl)\}\}/.test(text)) {
      problems.push(`${rel}: unfilled placeholder`)
    }
    if (/\.(tsx?|mjs|js)$/.test(rel)) {
      text.split("\n").forEach((line, i) => {
        if (routeLink.test(line)) {
          problems.push(
            `${rel}:${i + 1}: links to a deleted route: ${line.trim()}`
          )
        }
      })
    }
  }

  console.log(
    `Plain project ready (template v${templateVersion}, package "${packageName}", site name "${siteName}").`
  )
  console.log(
    `Deleted ${deleted.length} template-only paths; updated ${changed.length} files.`
  )
  if (problems.length) {
    console.error("\nProblems:\n" + problems.map((p) => `  ${p}`).join("\n"))
    process.exit(1)
  }
  console.log(
    '\nNext: npm run typecheck && npm run lint && npm run build. README\'s "Next steps" lists what to change first.'
  )
}

function run(cmd, cmdArgs, cwd) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(" ")}`)
  execFileSync(cmd, cmdArgs, { cwd, stdio: "inherit" })
}

function check(root, { keep }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "plain-check-"))
  const target = path.join(tmp, "plain-check")
  fs.mkdirSync(target)
  // Tracked plus new, not-ignored files: the working tree as a clone would
  // have it once committed.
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
      continue // deleted in the working tree
    }
    const dest = path.join(target, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    if (stat.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(src), dest)
    else fs.copyFileSync(src, dest)
  }
  console.log(`Copied ${files.length} files to ${target}`)

  try {
    // Same order as a real project: create-next-app installs and generates
    // the template's route types before the script runs.
    run("npm", ["ci", "--no-audit", "--no-fund"], target)
    run("npx", ["next", "typegen"], target)
    run(
      process.execPath,
      ["scripts/make-plain.mjs", "--name", "Prueba Plain"],
      target
    )
    run("npm", ["run", "typecheck"], target)
    run("npm", ["run", "lint"], target)
    run("npx", ["next", "build"], target)
  } catch {
    console.error(`\nCheck failed. The copy is kept for inspection: ${target}`)
    process.exit(1)
  }
  if (keep) {
    console.log(
      `\nCheck passed. Copy kept at ${target} (npx next start there to look at it).`
    )
  } else {
    fs.rmSync(tmp, { recursive: true, force: true })
    console.log("\nCheck passed.")
  }
}

const args = parseArgs(process.argv.slice(2))
if (args.help) {
  console.log(
    fs
      .readFileSync(fileURLToPath(import.meta.url), "utf8")
      .split("\n\nimport")[0]
  )
  process.exit(0)
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
if (args.check) check(root, args)
else makePlain(root, args)
