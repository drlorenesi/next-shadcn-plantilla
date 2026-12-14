# TODO's

## General

- **Typed environment variables:** add `lib/env.ts`, which validates env vars with Zod at startup and exports them typed, so a missing or malformed variable fails fast instead of at runtime. It becomes useful as soon as a project adds an email provider or auth secrets (the database modules already validate their own variables in `lib/db/`). Keep it working with zero variables, since none are required today.
- If the user needs **authentication**, https://better-auth.com/ is recommended.
- **More optional features for `make-plain.mjs`** (see "Optional features" in AGENTS.md), each a `FEATURES` entry with its flag, markers, `/docs` page and `--check` coverage:
  - `--auth`: Better Auth on PostgreSQL. The connectors repo (github.com/drlorenesi/next-database-connectors, `kit/`) has a starting point: `lib/auth.ts`, `lib/auth-client.ts`, the sign-up domain allowlist (`lib/auth-allowlist.ts` and its test), `lib/session.ts`, `db/auth_schema.sql` and the `db:setup` / `db:cleanup` scripts. It depends on `db.postgres`, so the script needs a way to say one feature requires another option.
  - When `--auth` lands: wire Better Auth's verification and reset emails to `lib/email/templates.ts` (`verificationEmail`, `resetPasswordEmail`) when `--email` is picked too.
- **Database modules** (`db-integration` passes in CI: real-engine tests plus the `next start` check):
  - Run `npm run db:up && npm run test:db` and `node scripts/check-next-db.mjs --docker` locally once Docker Desktop is installed (SQL Server needs Rosetta on Apple Silicon). Until then they run only in CI.
  - Not covered yet: old SQL Server versions without TLS 1.2, and a 24-hour soak with idle periods (the go-live checklist in `/docs/bases-de-datos` asks for it by hand).
  - A readiness route on `ping()` (see "Health check" in AGENTS.md), if a project's platform wants one.
- **Revisit `TARGET_GROWTH`** (`lib/reports/config.ts`, 10%): the dummy data grows about 6% a year (`ANNUAL_GROWTH` in `data/reports.ts`), so `/reportes/tendencia-de-ventas` always shows the business at about 96% of its goal. Decide which story the template should tell, or replace the constant with goals loaded from a table.

## Optional

- **More spam protection for `/contacto`**, only if spam gets past the trap field (honeypot). Each is independent; add the cheapest first:
  - **Minimum fill time:** the form records when it opened, and the action drops anything submitted in under ~3 s. Unsigned it stops simple bots; signing the timestamp (HMAC with a secret env var) stops bots that forge it.
  - **Link limit:** refuse messages with more than 2 or 3 URLs, with a field error under the message ("Incluye como máximo 2 enlaces"). Most contact-form spam is links.
  - **Per-visitor rate limit:** e.g. 3 messages an hour per IP, as a root error above the button. An in-memory counter works on a single `next start` server (the company-server case); on Vercel each instance has its own memory, so it needs shared storage (Upstash Redis or similar) or a Vercel Firewall rate-limit rule (check the plan).
  - Last resort: **Cloudflare Turnstile** as its own optional piece, off until its two keys are set (like email).

- **Sidebar layout for apps:** decide whether internal apps get a sidebar shell (shadcn `sidebar`), probably as a separate route group (e.g. `(app)`) next to `(main)`'s top-nav shell. It changes how an app built from the template is laid out, so it needs a decision before code.
- **Remaining base components** from the component review, each with a `/bloques` demo: Progress, Accordion, Scroll Area, Kbd, a copy button (the clipboard logic is in the data table's export), formatted-value components (`<Money>`, `<DateText>`, `<RelativeTime>` on `lib/format.ts` and `lib/dates.ts`), a Stat/KPI pulled out of `report-summary.tsx`, and a ⌘K command palette (`command`).
- **Move older pages to `PageHeader`:** the contact, report and catalog list pages still hand-build their title block.

- **CI:** a GitHub Actions workflow that runs `npm run typecheck`, `npm run lint`, `npx prettier --check "**/*.{ts,tsx}"` and `npm run build` on every push and pull request.
- **Tests:** Vitest for the schemas (`lib/validation.ts`, including `dateRangeSchema`'s date limits, and each route's `schema.ts`), the date helpers in `lib/dates.ts` (`parseDisplayDate`, `todayISO` across time zones) and Server Actions (see the `safe-action-testing` skill, not installed yet), then a few Playwright end-to-end tests that fill in the forms. Add them to CI once it exists. Vitest is already set up, but as part of the database feature (`vitest`, `vitest.config.ts` and the `test` scripts are in its `shared` list in `scripts/make-plain.mjs`): the first base test moves them out of it, so every plain project keeps them.
- **Application monitoring:** error tracking with [Sentry](https://sentry.io) (`npx @sentry/wizard@latest -i nextjs`), or a vendor-neutral setup through Next.js's `instrumentation.ts` (`onRequestError`) and OpenTelemetry. Things to check when adding it:
  - Report Server Action errors from `handleServerError` in `lib/safe-action.ts` (`Sentry.captureException(error)`). It catches unexpected errors and returns the generic message, so otherwise they never reach Sentry.
  - The wizard creates `app/global-error.tsx`: give it `<html lang="es">` and Spanish copy (see the open item in AGENTS.md).
  - Keep the DSN in `.env.local` / the host's env vars, not in code. Leave `sendDefaultPii` off and decide on Session Replay deliberately, since it can capture form input.
- **SEO basics for public sites:** `app/sitemap.ts`, `app/robots.ts` (allowing all crawlers, to stay neutral) and an Open Graph image (`app/opengraph-image`), all through Next.js metadata file conventions. Left out of the template on purpose (each project decides; see `/docs/que-no-incluye`): this would be an opt-in example, not a default.
