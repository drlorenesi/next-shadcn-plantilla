<!-- plain:remove-start -->
# Next.js template

A Next.js and shadcn/ui starting point for either a **public website** or a **private/internal web app**. Its defaults are neutral: nothing is locked down, indexed away or behind a login unless your project decides so.

It comes with a site shell (header with dropdown menus, theme toggle, footer), base components for both kinds of project, forms validated in the browser and on the server, auth pages, an installable PWA setup, and a set of demo screens (reports and catalogs for a fictional store) that show how data-heavy app screens are built. See [Starting a project](#starting-a-project) for what to keep and what to remove.
<!-- plain:remove-end -->
<!-- plain:add
# {{name}}

{{name}} started as a plain project from [next-shadcn-plantilla]({{templateRepo}}) (version {{templateVersion}}), a Next.js and shadcn/ui template: site shell (header with dropdown menus, theme toggle, footer), base components, forms validated in the browser and on the server, auth pages and an installable PWA setup.

The template's showcase is live at [{{showcaseUrl}}]({{showcaseUrl}}): every base component at `/bloques`, and reference screens (reports with charts and tables, create/edit forms with a data layer) at `/reportes` and `/catalogos`. Their source is in the template repo at [v{{templateVersion}}]({{templateRepo}}/tree/v{{templateVersion}}).

-->

## Getting started

You need Node.js 24 or later (`engines` in `package.json`; `.nvmrc` pins it for nvm, fnm and CI). npm refuses to install on older versions (`engine-strict` in `.npmrc`).

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

No environment variables are required. `.env.local` is optional and git-ignored; `.env.example` lists every variable (`cp .env.example .env.local`, then fill in only what you use). Without optional features, the only one is `ALLOWED_DEV_ORIGINS` (see [Testing on a phone](#testing-on-a-phone)); [Databases](#databases) and [Email](#email) list theirs.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server (Turbopack) |
| `npm run build` | Creates a production build |
| `npm run start` | Serves the production build (run `build` first) |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Generates the route types (`next typegen`), then type-checks with TypeScript without emitting files |
| `npm run format` | Formats every `.ts`/`.tsx` file with Prettier |

<!-- feature:db-start -->
With the database modules (see [Databases](#databases)), also `npm test` (their unit tests, with Vitest) and `npm run db:check` (connects to each database configured in `.env.local`).

<!-- feature:db-end -->
<!-- feature:email-start -->
With email (see [Email](#email)), also `npm run email:check` (logs in to the SMTP server in `.env.local`; add `-- --send` for a test message).

<!-- feature:email-end -->
Before committing, run `npm run typecheck` and `npm run lint`.

### Where things live

- `app/(main)/`: site pages, wrapped in the header, nav and footer.
- `app/(auth)/`: auth pages, shown as a centered card.
- `components/ui/`: shadcn/ui components. `components/`: the project's own components (base components, the site shell, and the demo's report and table pieces).
- `lib/`: shared code: navigation (`nav.ts`), form rules (`validation.ts`), the Server Action client (`safe-action.ts`), formatting (`format.ts`), dates (`dates.ts`), upload limits (`uploads.ts`).
<!-- feature:db-start -->
- `lib/db/`: database connection modules (see [Databases](#databases)); `scripts/check-*.ts` and `tests/db/` check and test them.
<!-- feature:db-end -->
<!-- feature:email-start -->
- `lib/email/`: sending email over SMTP (see [Email](#email)).
<!-- feature:email-end -->
<!-- plain:remove-start -->
- `data/`: the data access layer, the only code that talks to the database. Today it serves dummy data from `data/seed/`.
<!-- plain:remove-end -->
- `hooks/`: React hooks.
- `public/`: the brand mark (`mark.svg`), the app icons and the install screenshots.

<!-- plain:remove-start -->
## Starting a project

The template holds two kinds of code:

- **Base**, for any project: the shell (header, menus, footer, theme, 404 and error pages), `components/ui/`, the base components (all shown at `/bloques`), the form setup (`/contacto`, `lib/safe-action.ts`, `lib/validation.ts`), the auth pages, the health check (`/api/health`) and the PWA files.
- **Demo**: a fictional computer store in Guatemala, with reports (`/reportes`) and catalogs (`/catalogos`) on dummy data. They're reference implementations for data-heavy app screens, not features to ship.

### A plain project

To start without the demo, the gallery or the docs, the recommended way is the `crear-nueva-app` skill with a coding agent (see below). By hand, run this in a fresh copy of the template (not in the template itself, which it refuses). Replace `<version>` with the [latest release](https://github.com/drlorenesi/next-shadcn-plantilla/releases/latest) (`vX.Y.Z`):

```bash
npx create-next-app@latest my-project --example https://github.com/drlorenesi/next-shadcn-plantilla/tree/<version>
cd my-project
node scripts/make-plain.mjs --name "Mi proyecto" --description "Lo que hace."
```

It keeps the shell, the auth pages, `/contacto`, the health check, the PWA files, every base component and the agent skills, and deletes the rest (including `LICENSE`, unless you pass `--keep-license`). Its home page, README and AGENTS.md point to this repo and to the live showcase ([next-shadcn-plantilla.vercel.app](https://next-shadcn-plantilla.vercel.app)) for the reference screens. The script deletes itself when done.

It also asks which **optional features** to keep. Today that's the [database modules](#databases) (`--db mssql,mysql,postgres`, `--db all` or `--db none`) and [email](#email) (`--email smtp` or `--email none`); the flags answer without the prompt, and `--list-features` prints every feature and its options as JSON. Outside a terminal (an agent, CI) the flags are required, so nothing gets picked by default. Whatever isn't picked is deleted: its files, npm packages, scripts and `.env.example` section.

With a coding agent, the `crear-nueva-app` skill does all three steps: it finds the latest release, asks for the name, description and optional features, runs the script and checks that the project builds. It runs before a project exists, so install it for your user:

```bash
npx skills add drlorenesi/next-shadcn-plantilla --skill crear-nueva-app -g -a claude-code
```

`node scripts/make-plain.mjs --check` tests it on two temporary copies of this repo, one with every optional feature and one with none (install, plain, type-check, lint, test, build); `npm version` runs it before every release. The Plain projects paragraph in [AGENTS.md](AGENTS.md) explains the markers it uses and how releases work.

### For a website

1. Delete the demo: `app/(main)/reportes/`, `app/(main)/catalogos/`, `data/`, `lib/reports/`, `lib/pricing.ts`, `lib/catalog.ts`, and in `components/`: `report-page.tsx`, `report-filters.tsx`, `report-summary.tsx`, `report-skeleton.tsx`, `report-chart/`, `year-nav.tsx` and `product-combobox.tsx`.
2. In `/bloques`, delete the "Selección en un formulario" demo (`order-form.tsx`, `submitDemoOrder` in `actions.ts`, `orderSchema` in `schema.ts`, `OrderDemo` in `page.tsx`): it reads the demo catalog. Also remove the "Registro que no existe" entry from `ERROR_PAGES` in `page.tsx`, which links to a catalog record. Or delete the whole gallery once you no longer need it.
3. Remove "Reportes" and "Catálogos" from `lib/nav.ts`.
4. These are app building blocks a website rarely needs; remove what you don't use: data tables (`components/data-table/`, `lib/csv.ts`, `@tanstack/react-table`), charts (`components/ui/chart.tsx`, `hooks/use-media-query.ts`, `recharts`) and the date field (`components/date-field.tsx`, `components/ui/calendar.tsx`, `react-day-picker`). Keep `components/form-row.tsx`: `/bloques` and the home page use it.
5. No login? Delete `app/(auth)/`.
6. Delete `/prueba-error` (a test route for the error page) and rewrite the home page (`app/(main)/page.tsx`; delete `app/(main)/_home/` with it). If you keep it for a while, at least remove the Reportes and Catálogos cards (`DEMO_FEATURES` in `_home/features.tsx`), which link to the demo. `/docs` is Plantilla's own documentation (in Spanish, see below): replace it with your project's, or delete it.
7. Run `npm run typecheck` and `npm run build`: anything still importing a deleted file shows up there. Links don't: after deleting a route, search for its path (`/bloques`, `/prueba-error`, `/docs`…) in `lib/nav.ts`, `app/(main)/_home/` and `/bloques`' `ERROR_PAGES`.

### For a web app

1. Keep the demo screens as references while you build your own, and delete each one once a real screen covers its pattern.
2. Replace the bodies of the functions in `data/` with real queries (or `fetch` calls to your API), keeping their signatures. Then delete `data/store.ts`, `data/seed/` and `app/(main)/catalogos/_demo/` (the demo's per-visitor data and its reset button), and remove `<DemoNotice />` from the two catalog list pages if you keep them. The Data layer section of [AGENTS.md](AGENTS.md) explains the shape.
3. Add auth (see [Forms](#forms)), then an `authActionClient` in `lib/safe-action.ts` for actions that need a session. If you protect routes in `proxy.ts`, leave `/api/health`, `/manifest.webmanifest`, the icons and the screenshots public.

### Either way

- Change the name "Plantilla" and the description in `lib/site.ts` (metadata, manifest, header, mobile menu, auth pages, footer), the brand mark (`public/mark.svg`, then regenerate the icons) and the colors. AGENTS.md lists which files mirror each other.
- Retake the PWA screenshots in `public/screenshots/` once the home page changes.
- Go through [Before going live](#before-going-live).

The site's visible text is in Spanish; code and comments are in English. [AGENTS.md](AGENTS.md) holds the project's conventions. It's written for AI coding agents, but it's the most complete reference for people too.
<!-- plain:remove-end -->
<!-- plain:add
## Next steps

- Set the name and description in `lib/site.ts` (metadata, manifest, header, mobile menu, auth pages, footer).
- Replace the brand mark (`public/mark.svg`), regenerate the icons and bump their URLs in `app/manifest.ts`; then change the colors. AGENTS.md lists which files mirror each other.
- Rewrite the home page (`app/(main)/page.tsx`) and add your pages to the menu in `lib/nav.ts`.
- Data goes in a `data/` folder, one file per domain (the Data layer section of AGENTS.md explains the shape; the template's `data/` is a working example).
- No login? Delete `app/(auth)/`.
- Go through [Before going live](#before-going-live).

-->

## Working with coding agents

The template is set up for AI coding agents such as Claude Code or Codex:

- **[AGENTS.md](AGENTS.md)** holds the project's conventions and decisions; agents read it first. `CLAUDE.md` only imports it.
- **Skills** in `.agents/skills/` (linked from `.claude/skills/` for Claude Code), pinned in `skills-lock.json`: `next-dev-loop` (checks each change in the running app, from Next.js's side and the browser's), `next-performance` (finds why a route or request is slow), `shadcn`, six `safe-action-*` skills (Server Actions with next-safe-action), `vercel-react-best-practices` and `web-design-guidelines`. If they're missing after a clone, restore them with `npx skills install`. To use them in another project without the rest of the template, install them from their source repos (latest versions, not this project's pinned ones; `-a claude-code` picks the agent without asking, `-g` installs them for your user, across projects):

  ```bash
  npx skills add vercel/next.js --skill next-dev-loop next-performance
  npx skills add shadcn-ui/ui --skill shadcn
  npx skills add next-safe-action/skills --skill safe-action-client safe-action-forms safe-action-validation-errors safe-action-middleware safe-action-hooks safe-action-advanced
  npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices web-design-guidelines
  ```

- **`agent-browser`**, which `next-dev-loop` needs (0.31.1 or later), is a global CLI that drives a real Chrome. It isn't a project dependency, so install it once per machine:

  ```bash
  npm install -g agent-browser
  agent-browser install   # downloads the Chrome it drives
  ```

- AGENTS.md also refers to two skills the repo doesn't include: `dataviz` (validating chart palettes) and `pwa-brand-assets` (generating the icons). Without them, those two steps need another tool.

<!-- plain:remove-start -->
## Documentation site

`/docs` is this template's documentation in Spanish, meant to be published with the site: an introduction (what's included, base vs demo, folders, conventions, stack) and installation (setup, starting a website or an app, working with coding agents, what to wire up before going live, keeping it updated), themes (each design choice, from colors and dark mode to fonts, radius, density and chart palettes, and how to change it), and what the template leaves out on purpose (robots.txt, sharing metadata, AI discovery, security headers, external services, legal pages…), why, and how to add each. It's a translation of the parts of this README and AGENTS.md a developer starting a project needs.
<!-- plain:remove-end -->

## Progressive Web App

<!-- plain:remove-start -->
The template is an installable PWA: web app manifest (`app/manifest.ts`), app icons generated from `public/mark.svg`, theme color and install screenshots. There is no service worker, so there is no offline support. See the PWA section in [AGENTS.md](AGENTS.md) for the conventions and how to regenerate the icons.
<!-- plain:remove-end -->
<!-- plain:add
The site is an installable PWA: web app manifest (`app/manifest.ts`), app icons generated from `public/mark.svg` and theme color. There is no service worker, so there is no offline support. To get Chrome's richer install dialog, add one wide and one narrow screenshot to the manifest. See the PWA section in [AGENTS.md](AGENTS.md) for the conventions and how to regenerate the icons.
-->

### Testing on a phone

`next dev` only serves its scripts to `localhost`. To open the dev server from a phone on the same network, add your computer's LAN address to `.env.local` and let the dev server restart:

```bash
ALLOWED_DEV_ORIGINS=192.168.1.20
```

Without it the page loads but buttons and menus do nothing. Production builds don't need this.

<!-- feature:db-start -->
## Databases

`lib/db/` holds connection modules for the databases this project picked: SQL Server (`mssql.ts`), MySQL (`mysql.ts`) and PostgreSQL (`postgres.ts`). Each keeps one connection pool, validates its variables at startup, and exports `query<T>()` (typed rows, for `data/`), `execute()` (rows changed), `transaction()`, `dbErrorKind()` (duplicate, foreign key, timeout or connection), `ping()` and `runQuery()` (a generic, display-only result for tools). SQL Server always encrypts the connection; MySQL and PostgreSQL only with `MYSQL_SSL=true` / `POSTGRES_SSL=true` (or `sslmode` in the URL), and warn when they connect to another machine without it.

1. `cp .env.example .env.local` and fill in your database's section.
2. `npm run db:check` connects to each configured database and checks the pool and its limits. `npm test` runs the unit tests; `npm run db:up && npm run test:db` runs the integration tests against throwaway Docker servers, and CI runs them on every push.
3. Write the queries in `data/` functions, never in pages, with parameters instead of values in the SQL text (`@p0` on SQL Server, `?` on MySQL, `$1` on PostgreSQL). On SQL Server, pass a `VARCHAR` key column's type with `param(sql.VarChar(20), code)`, or the server can't use its index.

Before deploying, check that the host can reach the database: a server on a company network isn't reachable from Vercel. The full guide, in Spanish, is at [next-shadcn-plantilla.vercel.app/docs/bases-de-datos](https://next-shadcn-plantilla.vercel.app/docs/bases-de-datos); the Data layer section of AGENTS.md has the rules.

<!-- feature:db-end -->
<!-- feature:email-start -->
## Email

`lib/email/` sends email over SMTP with [Nodemailer](https://nodemailer.com), so it works with almost any provider. `email.ts` validates the `SMTP_*` variables and exports `sendEmail()`; `templates.ts` holds the Spanish messages (the contact message, plus email verification and password reset for when auth arrives), each with a plain-text and an HTML body.

1. In `.env.local`, fill in the email section: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `CONTACT_TO` (where `/contacto`'s messages go).
2. `npm run email:check` logs in without sending; `npm run email:check -- --send` also sends a test message to `CONTACT_TO`.

`/contacto` then delivers each message from `SMTP_FROM`, with the visitor's address as Reply-To. If a required variable or `CONTACT_TO` is missing, email is off: the form tells the visitor their message wasn't sent and keeps their text, and the server log names what's missing. Removing the variables from your host is how you turn the form off (during a spam wave, say) without changing code. A hidden trap field (honeypot) drops what most bots send; if spam still gets through, add a rate limit or a captcha. Before publishing, set up SPF, DKIM and DMARC for `SMTP_FROM`'s domain. The full guide, in Spanish, is at [next-shadcn-plantilla.vercel.app/docs/correo](https://next-shadcn-plantilla.vercel.app/docs/correo).

<!-- feature:email-end -->
## Forms

Forms use [React Hook Form](https://react-hook-form.com) and [Zod](https://zod.dev) for instant feedback in the browser. Every submission is validated again on the server, because browser checks can be bypassed.

- **Forms that call your own server code** use Server Actions through [next-safe-action](https://next-safe-action.dev). The server re-checks the input against the same Zod schema. `/contacto` is the working example: `schema.ts`, `actions.ts` and the form component sit side by side in `app/(main)/contacto/`.
- **Auth forms** (`/login`, `/registro`, `/recuperar`, `/restablecer`, and `/verificar` for an emailed or two-factor code) validate in the browser but don't submit anywhere yet. They're meant to call your auth library ([Better Auth](https://better-auth.com) is the suggested choice), whose own API validates on the server. Each form's `onSubmit` is the one place to fill in.
- Field rules used by more than one form (name, email, password) live in `lib/validation.ts`.
- Field errors show under each input. The outcome of a submit (success or a server error) shows in a toast.
<!-- plain:remove-start -->
- **File uploads** go through a Server Action too, as `File` objects checked by the same Zod schema; the server also checks each file's content. Requests are capped at 4.5 MB (`next.config.ts`), which is also Vercel's limit; larger files should go straight from the browser to your storage. `/bloques` has the working example.
<!-- plain:remove-end -->
<!-- plain:add
- **File uploads** go through a Server Action too, as `File` objects checked by the same Zod schema; the server also checks each file's content (`components/file-dropzone.tsx`, `lib/uploads.ts`). Requests are capped at 4.5 MB (`next.config.ts`), which is also Vercel's limit; larger files should go straight from the browser to your storage. The template's `/bloques` has the working example.
-->

### Before going live

Wire up these pieces:

<!-- feature:email-start -->
- **Contact form:** `app/(main)/contacto/actions.ts` sends each message to `CONTACT_TO` once the SMTP variables are set (see [Email](#email)). A hidden trap field (honeypot) drops most bot messages; if spam still gets through, add rate limiting or a captcha.
<!-- feature:email-end -->
<!-- feature:!email-start -->
- **Contact form:** `app/(main)/contacto/actions.ts` validates but sends nothing, and the form tells the visitor so. Add your email provider (or storage), and return `{ sent: true }` once it's delivered. A hidden trap field (honeypot) already drops most bot messages; add rate limiting or a captcha if spam gets through.
<!-- feature:!email-end -->
- **Auth:** replace each auth form's placeholder `onSubmit` with your auth library's call. `/restablecer` also needs the reset token from the emailed link, and `/verificar` the email or pending two-factor session.
<!-- plain:remove-start -->
- **File uploads:** the example action validates files and discards them. Store them (S3, R2, Vercel Blob…) under names you generate.
<!-- plain:remove-end -->
<!-- plain:add
- **File uploads:** if you add one, store the files (S3, R2, Vercel Blob…) under names you generate.
-->
- **Remote images:** `next/image` only serves local files until you allow your image host in `images.remotePatterns` (`next.config.ts`).
<!-- plain:remove-start -->
- **Public site:** consider adding `app/sitemap.ts`, `app/robots.ts` and a social sharing image (`app/opengraph-image`). See `/docs/que-no-incluye` for why they're left out.
<!-- plain:remove-end -->
<!-- plain:add
- **Public site:** consider adding `app/sitemap.ts`, `app/robots.ts` and a social sharing image (`app/opengraph-image`). The template's [/docs/que-no-incluye]({{showcaseUrl}}/docs/que-no-incluye) explains why they're left out and how to add each.
-->

The full conventions are in the Forms section of [AGENTS.md](AGENTS.md).

## Keeping it updated

- **Next.js:** `npx next upgrade` updates Next.js, React and `eslint-config-next` together and runs the codemods. `npx next@canary upgrade --agent=latest` has a coding agent do it and verify the result. Since 16.4, `next dev` and `next build` also remind you when your version has a known security advisory, and since 16.5 `next dev` keeps a short block about those reminders at the top of AGENTS.md (`nextjs-agent-upgrade`; commit it, and set `experimental.agentUpgrade: false` to turn both off). To have a hosted agent check for upgrades every day and open a pull request, run `npx next@canary upgrade --ci` (needs a GitHub repository and an agent API key; the template doesn't set it up).
- **Other packages:** `npm outdated` lists them, `npm update --save` applies minor and patch updates (and records the tested versions in `package.json`), and major versions go one at a time after reading their changelog.
- **shadcn/ui components:** npm doesn't update them, since their source lives in `components/ui/`. Compare a component with upstream using `npx shadcn@latest add <name> --diff`, and merge by hand the files AGENTS.md lists as changed locally.
- **Agent skills:** `npx skills update -p` (versions are pinned in `skills-lock.json`). Update `agent-browser` too: `npm install -g agent-browser@latest`, then `agent-browser install` for its Chrome. If the global install fails with `EACCES`, npm's global folder belongs to root: run it with `sudo`, or point npm at a folder you own (`npm config set prefix ~/.npm-global`).

<!-- plain:remove-start -->
After each update, run `npm run typecheck`, `npm run lint` and `npm run build`, then click through `/bloques`, a report and a form. The Keeping it updated section of [AGENTS.md](AGENTS.md) has the full step-by-step procedure (including what to do when `npx next upgrade` fails), and what to watch for each package.
<!-- plain:remove-end -->
<!-- plain:add
After each update, run `npm run typecheck`, `npm run lint` and `npm run build`, then click through the forms (`/contacto`, `/login`, `/verificar`). The Keeping it updated section of [AGENTS.md](AGENTS.md) has the full step-by-step procedure (including what to do when `npx next upgrade` fails), and what to watch for each package.
-->

## Components

<!-- plain:remove-start -->
`/bloques` is the gallery of the base components, with their common variants and copyable examples: buttons, label/value fields, badges and external links, confirmation dialogs, breadcrumb, image, alert, avatar, dialog, tooltip, tabs, description list, empty and loading states, error pages, and form controls (product search, radio options, switches, toggle groups, one-time codes, file upload). Add new base components there too. The home page shows a few of them composed into an app screen, as a first impression; `/bloques` is the complete reference.
<!-- plain:remove-end -->
<!-- plain:add
The template's [/bloques]({{showcaseUrl}}/bloques) is the gallery of the base components this project includes, with their common variants and copyable examples: buttons, label/value fields, badges and external links, confirmation dialogs, breadcrumb, image, alert, avatar, dialog, tooltip, tabs, description list, empty and loading states, error pages, and form controls (radio options, switches, toggle groups, one-time codes, file upload).
-->

### Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

Some components in `components/ui/` have local changes, such as extra sizes, Spanish labels and mobile font sizes. Re-adding one of them, or adding a component that depends on it, overwrites those changes. Decline the overwrite prompt, or compare first with `--diff`. AGENTS.md lists which files are changed.

### Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
