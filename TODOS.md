# TODO's

## General

- **Typed environment variables:** add `lib/env.ts`, which validates env vars with Zod at startup and exports them typed, so a missing or malformed variable fails fast instead of at runtime. It becomes useful as soon as a project adds an email provider, a database or auth secrets. Keep it working with zero variables, since none are required today.
- If the user needs **authentication**, https://better-auth.com/ is recommended.
- **Revisit `TARGET_GROWTH`** (`lib/reports/config.ts`, 10%): the dummy data grows about 6% a year (`ANNUAL_GROWTH` in `data/reports.ts`), so `/reportes/tendencia-de-ventas` always shows the business at about 96% of its goal. Decide which story the template should tell, or replace the constant with goals loaded from a table.

## Optional

- **Sidebar layout for apps:** decide whether internal apps get a sidebar shell (shadcn `sidebar`), probably as a separate route group (e.g. `(app)`) next to `(main)`'s top-nav shell. It changes how an app built from the template is laid out, so it needs a decision before code.
- **Remaining base components** from the component review, each with a `/bloques` demo: Progress, Accordion, Scroll Area, Kbd, a copy button (the clipboard logic is in the data table's export), formatted-value components (`<Money>`, `<DateText>`, `<RelativeTime>` on `lib/format.ts` and `lib/dates.ts`), a Stat/KPI pulled out of `report-summary.tsx`, and a ⌘K command palette (`command`).
- **Move older pages to `PageHeader`:** the contact, report and catalog list pages still hand-build their title block.

- **CI:** a GitHub Actions workflow that runs `npm run typecheck`, `npm run lint`, `npx prettier --check "**/*.{ts,tsx}"` and `npm run build` on every push and pull request.
- **Tests:** Vitest for the schemas (`lib/validation.ts`, including `dateRangeSchema`'s date limits, and each route's `schema.ts`), the date helpers in `lib/dates.ts` (`parseDisplayDate`, `todayISO` across time zones) and Server Actions (see the `safe-action-testing` skill, not installed yet), then a few Playwright end-to-end tests that fill in the forms. Add them to CI once it exists.
- **Application monitoring:** error tracking with [Sentry](https://sentry.io) (`npx @sentry/wizard@latest -i nextjs`), or a vendor-neutral setup through Next.js's `instrumentation.ts` (`onRequestError`) and OpenTelemetry. Things to check when adding it:
  - Report Server Action errors from `handleServerError` in `lib/safe-action.ts` (`Sentry.captureException(error)`). It catches unexpected errors and returns the generic message, so otherwise they never reach Sentry.
  - The wizard creates `app/global-error.tsx`: give it `<html lang="es">` and Spanish copy (see the open item in AGENTS.md).
  - Keep the DSN in `.env.local` / the host's env vars, not in code. Leave `sendDefaultPii` off and decide on Session Replay deliberately, since it can capture form input.
- **SEO basics for public sites:** `app/sitemap.ts`, `app/robots.ts` (allowing all crawlers, to stay neutral) and an Open Graph image (`app/opengraph-image`), all through Next.js metadata file conventions. Left out of the template on purpose (each project decides; see `/docs/que-no-incluye`): this would be an opt-in example, not a default.
