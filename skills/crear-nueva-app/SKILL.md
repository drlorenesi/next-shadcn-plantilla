---
name: crear-nueva-app
description: Start a new Next.js project from Plantilla (github.com/drlorenesi/next-shadcn-plantilla), the shadcn/ui template with a site shell, forms, auth pages and optional modules such as database connections. Use when the user wants to create, scaffold or start a new app or website "from Plantilla", "from the template" or with this stack, and asks which optional modules to include.
---

# New project from Plantilla

Creates a plain project from the latest **release** of Plantilla: the template's shell, base components, forms and agent setup, without its demo, gallery or docs, plus only the optional features the user picks (database modules and email today; auth and others later).

The template's own `scripts/make-plain.mjs` does the work. This skill gathers the answers, runs it with explicit flags and verifies the result. Never edit the copy by hand to do what the script does.

## 1. Ask the basics

Ask in one round, unless the request already says:

- **Folder** for the project (kebab-case, e.g. `mi-proyecto`). It must not exist yet.
- **Site name** shown in the header, metadata and manifest (e.g. "Mi proyecto").
- **Description**: one sentence of what it does.

## 2. Find the latest release

Use only a published release tag, never `main`: a tag only becomes a release after the template's checks pass.

```bash
git ls-remote --tags --refs https://github.com/drlorenesi/next-shadcn-plantilla 'v*' \
  | sed 's|.*refs/tags/||' | sort -V | tail -1
```

## 3. Download it

```bash
npx create-next-app@latest <folder> --use-npm \
  --example https://github.com/drlorenesi/next-shadcn-plantilla/tree/<tag>
```

create-next-app installs the dependencies and makes the first commit. Work inside `<folder>` from here on.

## 4. Ask about the optional features

Read them from the downloaded script; don't rely on a list written here, since releases add features:

```bash
node scripts/make-plain.mjs --list-features
```

It prints JSON: each feature has an `id`, a `flag`, a `question`, a `help` line, `multiple` (whether several options can be picked) and its `options` (`id`, `label`). Ask the user about every feature in one round, showing each `question` with its `help` and options. Offer "none" for each; with `multiple`, let them pick several. Don't pick for them, and don't assume "none": a project that needs a database later can copy the module from the template, but it's easier now.

If the command fails with `Unknown option: --list-features`, the release predates optional features: skip this step and the feature flags below.

## 5. Run the script with every flag

Your shell isn't a terminal, so the script won't prompt: pass **every** feature's flag, with the picked option ids comma-separated, or `none`:

```bash
node scripts/make-plain.mjs --name "<site name>" --description "<description>" \
  --db mssql,postgres --email none
```

If it fails, report its message and stop; don't work around it by editing files.

## 6. Verify

```bash
npm run typecheck && npm run lint && npm run build
```

Also run `npm test` when `package.json` has a `test` script (the database modules bring one). Report any failure with its output.

## 7. Report and hand over

Don't commit: show `git status --short` and let the user commit (suggest `chore: start from Plantilla <tag>`). Then tell them:

- the release used and the features picked;
- for each picked feature, its first step (all start with `cp .env.example .env.local`, once). For databases: fill in the picked database's variables, then `npm run db:check`. For email: fill in the `SMTP_*` variables and `CONTACT_TO`, then `npm run email:check -- --send`. Without email, `/contacto` validates messages but doesn't deliver them until the project adds a way to;
- that `README.md` ("Next steps") and `AGENTS.md` in the project explain the rest.
