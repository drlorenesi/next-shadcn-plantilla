#!/usr/bin/env node
// Turns a fresh copy of the template into a plain project: the site shell, the
// auth pages, /contacto, the health check, the PWA files and every base
// component, without the demo, the gallery or the docs. See "Plain projects" in
// AGENTS.md.
//
//   node scripts/make-plain.mjs [--name "Mi app"] [--description "…"] [--keep-license]
//                               [--db mssql,mysql,postgres | --db all | --db none]
//                               [--email smtp | --email none]
//   node scripts/make-plain.mjs --list-features
//   node scripts/make-plain.mjs --check [--keep]
//
// The first form runs in the new project's folder and deletes itself when done.
// Optional features (see FEATURES) are chosen with their flag; without it, the
// script asks in a terminal and stops elsewhere (an agent or CI must pass it).
// --list-features prints the features and their options as JSON, for tools
// that ask on the script's behalf (the crear-nueva-app skill).
// --check runs it on a temporary copy of this repo, once with every feature
// and once with none, then installs, type-checks, lints, tests and builds
// there, so the template can verify it before a release.

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { createInterface } from "node:readline/promises"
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
  // This tool, the skill that runs it, and the template's release workflow (it
  // runs this tool; the overlay replaces ci.yml with a plain one).
  "scaffold",
  "skills",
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

// Optional features: each project keeps only the options it picks. An option
// lists what it brings in: paths (deleted when it isn't picked), npm packages
// (uninstalled) and package.json scripts (removed). `shared` is what every
// option of the feature needs, removed only when none is picked. Code inside
// shared files is marked with `feature:<id>` blocks (see FEATURE_MARKER):
// `db` stays when any database is picked, `db.mssql` only with SQL Server.
// Adding a feature (auth, email…) is a new entry here plus its markers; the
// prompt, the flag, --list-features and --check pick it up. AGENTS.md
// ("Optional features") explains the rules.
const FEATURES = [
  {
    id: "db",
    flag: "--db",
    question: "Database modules",
    help: "Connection pools and query helpers in lib/db/, connection checks (npm run db:check) and their tests.",
    multiple: true,
    shared: {
      paths: [
        "lib/db/db-types.ts",
        "scripts/check-db.ts",
        "scripts/_check-utils.ts",
        "tests/db/_helpers.ts",
        "tests/db/db-types.test.ts",
        "tests/integration/_suite.ts",
        "tests/integration/_env.ts",
        "tests/integration/_reachable.ts",
        "tests/integration/_shutdown-child.ts",
        "tests/integration/docker.env",
        "scripts/check-next-db.mjs",
        "docker-compose.db.yml",
        "vitest.config.ts",
        "docs/db-modules/query-abstraction.md",
      ],
      packages: ["vitest"],
      scripts: [
        "test",
        "test:watch",
        "test:db",
        "db:check",
        "db:up",
        "db:down",
      ],
    },
    options: [
      {
        id: "mssql",
        label: "SQL Server",
        paths: [
          "lib/db/mssql.ts",
          "scripts/check-mssql.ts",
          "tests/db/mssql.test.ts",
          "tests/integration/mssql.test.ts",
          "docs/db-modules/mssql-testing-report.md",
        ],
        packages: ["mssql", "@types/mssql"],
        scripts: ["db:check-mssql"],
      },
      {
        id: "mysql",
        label: "MySQL",
        paths: [
          "lib/db/mysql.ts",
          "scripts/check-mysql.ts",
          "tests/db/mysql.test.ts",
          "tests/integration/mysql.test.ts",
          "docs/db-modules/mysql-testing-report.md",
        ],
        packages: ["mysql2"],
        scripts: ["db:check-mysql"],
      },
      {
        id: "postgres",
        label: "PostgreSQL",
        paths: [
          "lib/db/postgres.ts",
          "scripts/check-postgres.ts",
          "tests/db/postgres.test.ts",
          "tests/integration/postgres.test.ts",
          "docs/db-modules/postgres-testing-report.md",
        ],
        packages: ["pg", "@types/pg"],
        scripts: ["db:check-postgres"],
      },
    ],
  },
  {
    id: "email",
    flag: "--email",
    question: "Email",
    help: "Sending email over SMTP (lib/email/, Nodemailer): /contacto delivers its messages, plus the Spanish auth emails for later and npm run email:check.",
    multiple: false,
    shared: {},
    options: [
      {
        id: "smtp",
        label: "SMTP (Nodemailer)",
        paths: ["lib/email", "scripts/check-email.ts"],
        packages: ["nodemailer"],
        scripts: ["email:check"],
      },
    ],
  },
]

// `// feature:db.mssql-start` … `// feature:db.mssql-end` in code,
// `<!-- feature:db-start -->` in Markdown, `# feature:db-start` in .env files.
// Blocks can nest (a `db.mssql` block inside a `db` block). A `!` keeps the
// block only when the feature is NOT picked (`feature:!db-start`), for text
// that says what to do without it.
const FEATURE_MARKER =
  /^\s*(?:\/\/|#|<!--)\s*feature:(!?[a-z][a-z0-9.-]*?)-(start|end)\s*(?:-->)?\s*$/

const MARKED_EXTENSIONS = new Set([".md", ".ts", ".tsx", ".mjs", ".js", ".css"])
// Files without one of those extensions that may carry feature markers
// (`# feature:…` lines; the `plain:` markers don't apply to them).
const MARKED_FILES = new Set([".env.example", "docker.env"])
const FEATURE_ONLY_EXTENSIONS = new Set([".yml", ".yaml"])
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
  const args = {
    name: null,
    description: null,
    keepLicense: false,
    // Feature id → array of picked option ids, for the flags that were given.
    features: {},
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const feature = FEATURES.find((f) => f.flag === arg)
    if (feature) {
      // A bare flag (no value, or another flag next) means every option.
      const next = argv[i + 1]
      const value = next === undefined || next.startsWith("--") ? "all" : next
      if (value === next) i++
      args.features[feature.id] = parseChoice(feature, value, arg)
    } else if (arg === "--name") args.name = argv[++i]
    else if (arg === "--description") args.description = argv[++i]
    else if (arg === "--keep-license") args.keepLicense = true
    else if (arg === "--list-features") args.listFeatures = true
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

/**
 * "mssql,mysql", "all" or "none" (also numbers, from the prompt) → option ids.
 * `source` names where the value came from, for the error message.
 */
function parseChoice(feature, value, source) {
  const text = value.trim().toLowerCase()
  if (text === "" || text === "none") return []
  if (text === "all") return feature.options.map((o) => o.id)
  const picked = []
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    const byNumber = /^\d+$/.test(part)
      ? feature.options[Number(part) - 1]
      : null
    const option = byNumber ?? feature.options.find((o) => o.id === part)
    if (!option) {
      fail(
        `${source}: unknown option "${part}". Choose from ${feature.options
          .map((o) => o.id)
          .join(", ")}, or all / none.`
      )
    }
    if (!picked.includes(option.id)) picked.push(option.id)
  }
  if (!feature.multiple && picked.length > 1) {
    fail(`${source}: pick only one option.`)
  }
  return picked
}

/** Features without a flag are asked in a terminal; anywhere else it stops. */
async function resolveFeatures(given) {
  const missing = FEATURES.filter((f) => !(f.id in given))
  if (missing.length === 0) return given
  if (!process.stdin.isTTY) {
    fail(
      `choose the optional features with ${missing
        .map(
          (f) => `${f.flag} <${f.options.map((o) => o.id).join(",")}|all|none>`
        )
        .join(" ")} (nothing to ask here: this isn't a terminal).`
    )
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const chosen = { ...given }
  try {
    for (const feature of missing) {
      console.log(`\n${feature.question}: ${feature.help}`)
      feature.options.forEach((o, i) =>
        console.log(`  ${i + 1}. ${o.label} (${o.id})`)
      )
      const hint = feature.multiple
        ? "numbers or names, comma-separated; all; Enter for none"
        : "a number or name; Enter for none"
      const answer = await rl.question(`Which ones? (${hint}): `)
      chosen[feature.id] = parseChoice(feature, answer, feature.flag)
    }
  } catch (error) {
    // Ctrl+C or Ctrl+D at the prompt. Nothing has been changed yet.
    if (error?.code === "ABORT_ERR") fail("cancelled; nothing was changed.")
    throw error
  } finally {
    rl.close()
  }
  return chosen
}

/** Marker ids that stay: `db` when any option is picked, `db.mssql` when it is. */
function keptMarkerIds(chosen) {
  const kept = new Set()
  for (const feature of FEATURES) {
    const picked = chosen[feature.id] ?? []
    if (picked.length) kept.add(feature.id)
    for (const id of picked) kept.add(`${feature.id}.${id}`)
  }
  return kept
}

const KNOWN_MARKER_IDS = new Set(
  FEATURES.flatMap((f) => [f.id, ...f.options.map((o) => `${f.id}.${o.id}`)])
)

/**
 * Removes the `feature:` blocks for options that weren't picked, and the
 * marker lines of those that were. Returns null if the file has none.
 */
function applyFeatureMarkers(text, file, kept) {
  if (!text.includes("feature:")) return null
  const out = []
  const stack = [] // { id, line }
  text.split("\n").forEach((line, i) => {
    const match = FEATURE_MARKER.exec(line)
    if (!match) {
      const keep = stack.every((block) =>
        block.id.startsWith("!")
          ? !kept.has(block.id.slice(1))
          : kept.has(block.id)
      )
      if (keep) out.push(line)
      return
    }
    const [, id, edge] = match
    if (!KNOWN_MARKER_IDS.has(id.replace(/^!/, ""))) {
      fail(`${file}:${i + 1}: unknown feature marker "${id}"`)
    }
    if (edge === "start") stack.push({ id, line: i + 1 })
    else if (stack.at(-1)?.id !== id) {
      fail(`${file}:${i + 1}: feature:${id}-end doesn't close the open block`)
    } else stack.pop()
  })
  if (stack.length) {
    fail(
      `${file}:${stack.at(-1).line}: feature:${stack.at(-1).id} block is never closed`
    )
  }
  let result = out.join("\n")
  if (file.endsWith(".md")) result = result.replace(/\n{3,}/g, "\n\n")
  return result
}

/** What the options that weren't picked bring in, to delete or uninstall. */
function unpickedParts(chosen) {
  const paths = []
  const packages = []
  const scripts = []
  for (const feature of FEATURES) {
    const picked = chosen[feature.id] ?? []
    const parts = feature.options.filter((o) => !picked.includes(o.id))
    if (picked.length === 0) parts.push(feature.shared)
    for (const part of parts) {
      paths.push(...(part.paths ?? []))
      packages.push(...(part.packages ?? []))
      scripts.push(...(part.scripts ?? []))
    }
  }
  return { paths, packages, scripts }
}

/** "SQL Server, PostgreSQL" or "none", for the summary. */
function describeChoice(feature, picked) {
  if (!picked.length) return "none"
  return feature.options
    .filter((o) => picked.includes(o.id))
    .map((o) => o.label)
    .join(", ")
}

/** Deletes now-empty folders above a deleted path, up to the project root. */
function removeEmptyParents(root, rel) {
  let dir = path.dirname(path.join(root, rel))
  while (dir.startsWith(root + path.sep)) {
    if (!fs.existsSync(dir) || fs.readdirSync(dir).length) break
    fs.rmdirSync(dir)
    dir = path.dirname(dir)
  }
}

function isMarkable(rel) {
  return (
    MARKED_EXTENSIONS.has(path.extname(rel)) ||
    FEATURE_ONLY_EXTENSIONS.has(path.extname(rel)) ||
    MARKED_FILES.has(path.basename(rel))
  )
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

async function makePlain(root, args) {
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

  // Ask (or read the flags) before touching anything.
  const chosen = await resolveFeatures(args.features)
  const kept = keptMarkerIds(chosen)
  const unpicked = unpickedParts(chosen)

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
  // Then what the optional features that weren't picked bring in.
  for (const rel of unpicked.paths) {
    fs.rmSync(path.join(root, rel), { recursive: true, force: true })
    removeEmptyParents(root, rel)
  }
  const scriptsDir = path.join(root, "scripts")
  if (fs.existsSync(scriptsDir) && fs.readdirSync(scriptsDir).length === 0) {
    fs.rmdirSync(scriptsDir)
  }

  // 2. Markers (feature blocks first, then template-only) and placeholders.
  const changed = []
  for (const rel of walk(root, root)) {
    if (!isMarkable(rel)) continue
    const file = path.join(root, rel)
    const text = fs.readFileSync(file, "utf8")
    const featured = applyFeatureMarkers(text, rel, kept) ?? text
    const marked = MARKED_EXTENSIONS.has(path.extname(rel))
      ? (applyMarkers(featured, rel) ?? featured)
      : featured
    // Checked after both passes: text that explains the markers lives in
    // template-only blocks, which the plain: pass has just removed.
    if (/^\s*(?:\/\/|#|<!--)\s*feature:/m.test(marked)) {
      fail(`${rel}: a feature: marker is left over (misspelled?)`)
    }
    const filled = fillPlaceholders(marked, values)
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
  for (const name of unpicked.scripts) delete pkg.scripts?.[name]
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

  // 4. Packages of the options that weren't picked. npm updates package.json,
  //    the lockfile and node_modules together (create-next-app already
  //    installed them).
  const installed = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ])
  const uninstall = [...new Set(unpicked.packages)].filter((p) =>
    installed.has(p)
  )
  if (uninstall.length && fs.existsSync(path.join(root, "node_modules"))) {
    run("npm", ["uninstall", "--no-audit", "--no-fund", ...uninstall], root)
  } else if (uninstall.length) {
    // Not installed yet (a plain clone): drop them from package.json, and the
    // next `npm install` updates the lockfile.
    for (const name of uninstall) {
      delete pkg.dependencies?.[name]
      delete pkg.devDependencies?.[name]
    }
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n")
    console.log(
      `Removed ${uninstall.join(", ")} from package.json; run npm install.`
    )
  }

  // 5. Leftovers: placeholders and links to deleted routes.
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
  for (const feature of FEATURES) {
    console.log(
      `${feature.question}: ${describeChoice(feature, chosen[feature.id])}.`
    )
  }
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

// Both ends of the feature choices: if every option builds and no option
// builds, a kept file that imports a feature's file shows up in one of them.
const CHECK_VARIANTS = [
  { label: "every feature", flags: FEATURES.flatMap((f) => [f.flag, "all"]) },
  { label: "no features", flags: FEATURES.flatMap((f) => [f.flag, "none"]) },
]

function copyWorkingTree(root, target) {
  fs.mkdirSync(target, { recursive: true })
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
}

function check(root, { keep }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "plain-check-"))
  for (const [i, variant] of CHECK_VARIANTS.entries()) {
    const target = path.join(tmp, `plain-check-${i + 1}`)
    console.log(`\n=== Plain project with ${variant.label} ===`)
    copyWorkingTree(root, target)
    try {
      // Same order as a real project: create-next-app installs and generates
      // the template's route types before the script runs.
      run("npm", ["ci", "--no-audit", "--no-fund"], target)
      run("npx", ["next", "typegen"], target)
      run(
        process.execPath,
        ["scripts/make-plain.mjs", "--name", "Prueba Plain", ...variant.flags],
        target
      )
      run("npm", ["run", "typecheck"], target)
      run("npm", ["run", "lint"], target)
      const pkg = JSON.parse(
        fs.readFileSync(path.join(target, "package.json"), "utf8")
      )
      if (pkg.scripts?.test) run("npm", ["test"], target)
      run("npx", ["next", "build"], target)
    } catch {
      console.error(
        `\nCheck failed (${variant.label}). The copy is kept for inspection: ${target}`
      )
      process.exit(1)
    }
  }
  if (keep) {
    console.log(
      `\nCheck passed. Copies kept in ${tmp} (npx next start in one to look at it).`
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
if (args.listFeatures) {
  const list = FEATURES.map((f) => ({
    id: f.id,
    flag: f.flag,
    question: f.question,
    help: f.help,
    multiple: f.multiple,
    options: f.options.map((o) => ({ id: o.id, label: o.label })),
  }))
  console.log(JSON.stringify(list, null, 2))
  process.exit(0)
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
if (args.check) check(root, args)
else await makePlain(root, args)
