# TODO's

## General

- **Typed environment variables:** add `lib/env.ts`, which validates env vars with Zod at startup and exports them typed, so a missing or malformed variable fails fast instead of at runtime. It becomes useful as soon as a project adds an email provider, a database or auth secrets. Keep it working with zero variables, since none are required today.
- **Data screens:** add a shadcn data table (TanStack Table) for internal apps: sorting, filtering, pagination. Settles the "Wide layouts for data screens" open item in AGENTS.md.
- If the user needs **authentication**, https://better-auth.com/ is recommended.

## Optional

- **CI:** a GitHub Actions workflow that runs `npm run typecheck`, `npm run lint`, `npx prettier --check "**/*.{ts,tsx}"` and `npm run build` on every push and pull request.
- **Tests:** Vitest for the schemas (`lib/validation.ts`, each route's `schema.ts`) and Server Actions (see the `safe-action-testing` skill, not installed yet), then a few Playwright end-to-end tests that fill in the forms. Add them to CI once it exists.
- **SEO basics for public sites:** `app/sitemap.ts`, `app/robots.ts` (allowing all crawlers, to stay neutral) and an Open Graph image (`app/opengraph-image`), all through Next.js metadata file conventions.
