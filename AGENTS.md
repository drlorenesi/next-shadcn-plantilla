<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project notes

> **Maintaining these notes:** this section (below the Next.js-managed block) is the single place for project context. `CLAUDE.md` only imports this file. When asked to update the project notes, CLAUDE.md, or AGENTS.md, edit here. Never edit inside the `nextjs-agent-rules` markers: `next dev` rewrites that block. Record lasting decisions and conventions, not a changelog (git history covers that).

Template for a site shell modeled on ui.shadcn.com: sticky header with dropdown nav, theme toggle, padded content, sticky footer, plus placeholder test routes.

The site's name is **Plantilla** (metadata, header, mobile menu, footer). "Template" refers only to this repo.

The goal is a general app template a developer can start from for either a public site or a private/internal app. Keep defaults neutral: don't make it closed or locked down by default (no crawler blocking, `noindex`, or required auth). Those choices belong to each project built from it.

## Stack

- Next.js 16.4 (App Router, Turbopack), React 19, Tailwind v4.
- shadcn/ui with style `base-mira`, which is built on **Base UI**, not Radix:
  - Compose with `render={<Link href=… />}`, never `asChild`.
  - A Base UI `Button` that renders a non-button needs `nativeButton={false}`. For links that look like buttons, prefer `<Link className={buttonVariants()}>`.
  - `cn` comes from the `cn` package (shadcn's). `@/lib/utils` re-exports it.
- **Density: compact by default, comfortable on request.**
  - `base-mira` was chosen on purpose. Apps built from this template are expected to have data-heavy screens: many fields and values on one route, especially on large viewports (e.g. an ERP-style item form with two columns of label/value rows plus a pricing panel). Compact is the default: `h-7` controls, `text-xs` text, `Field` gap-2, `FieldGroup` gap-4.
  - Comfortable sizing (`<Card size="lg">`, `<Input size="lg">`, `<Button size="xl">`, see the local additions below) is opt-in, for sparse pages where first impression and mobile matter most: the auth forms, maybe landing pages. Don't make it the default, and don't use it on data-entry screens.
  - For label/value forms, use `Field orientation="responsive"` (label beside the input on wide screens, stacked on mobile) or `"horizontal"`, not a hand-built table layout.
  - Compact still works on mobile: 28px controls clear WCAG 2.5.8's 24px minimum target size, and inputs use 16px text below `md` so iOS doesn't zoom on focus.
- Add components with `npx shadcn@latest add <name>`. To restyle one, edit its source in `components/ui/` (the shadcn skill rule: `className` is for layout only).
- `next.config.ts` sends two neutral headers on every route (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`) and sets `poweredByHeader: false` (no `X-Powered-By`). `X-Frame-Options`/`frame-ancestors` is left out on purpose: whether the site can be embedded is each project's choice.
- Local additions to shadcn sources. Re-adding a component overwrites them, so diff before accepting:
  - `button.tsx`: a `header` variant and an `icon-xl` size (site header controls), plus an `xl` size (h-9, text-sm).
  - `input.tsx`: 16px text below `md` (stops iOS Safari zooming on focus) and a `size="lg"` variant (h-9). This `size` replaces the native input attribute.
  - `card.tsx`: `size="lg"` (24px spacing, text-sm). Inside it, `label.tsx` and `field.tsx` scale up their text and gaps via `group-data-[size=lg]/card` (`FieldError` included).
  - `textarea.tsx`: 16px text below `md`, like `input.tsx`.
  - `spinner.tsx`: Spanish `aria-label` ("Cargando"). Next to visible text that already says what's happening, pass `aria-hidden`.
  - `toast.tsx`: Spanish `aria-label`s on the close button ("Cerrar notificación") and the viewport ("Notificaciones"); the success icon uses `text-success`. Adding it also asks for `button`: decline that overwrite.
  - `input-group.tsx`: `InputGroupInput` takes our `Input`'s props (`React.ComponentProps<typeof Input>`), since our `size` is a variant, not the native attribute. Adding `input-group` (or anything that depends on it) also asks for `button`, `input` and `textarea`: decline those overwrites.
  - `table.tsx`: readability for long data tables. Header and footer are solid `bg-muted` bands with `font-semibold`; body rows are zebra-striped (`even` rows `bg-muted/60`, `/40` in dark, where muted sits further from the card), inside a full grid (row borders plus column borders on every cell but the last, whose edge is the wrapper's ring; the totals row drops the column borders so its empty cells don't look like boxes); row hover is full `bg-muted`. Keep the order header/footer > hover > stripe, so stripes never compete with the frame. `DataTable`'s sort buttons override ghost's hover (`hover:bg-foreground/5`), which would vanish on the header band.
  - These sizes match login-01's new-york-v4 sizing. See "Density" above for when to use them.

## Forms

- **Every form that submits data is validated on the server.** Browser validation is only instant feedback and can be bypassed. The same Zod schema runs in both places.
- Browser side: React Hook Form + Zod (`zodResolver`), rendered with shadcn's `Field` components and RHF's `Controller`, following ui.shadcn.com/docs/forms/react-hook-form. The `base-mira` registry has no `Form` wrapper (`shadcn add form` adds nothing), so don't add one.
- Server side: Server Actions through next-safe-action (project skills: `safe-action-client`, `safe-action-forms`, `safe-action-validation-errors`, `safe-action-middleware`). The shared client is `actionClient` in `lib/safe-action.ts`; its `handleServerError` logs and returns a generic Spanish message, so internal errors never reach the browser. `/contacto` is the reference implementation, colocated per route:
  - `schema.ts`: the Zod schema. It stays out of the `"use client"` form so `actions.ts` can import it.
  - `actions.ts`: `"use server"`, `actionClient.inputSchema(schema).action(async ({ parsedInput }) => …)`. Expected failures use the helpers, never `return { error }` or a bare `throw` (which `handleServerError` turns into the generic message):
    - Tied to a field (e.g. email already registered): `returnValidationErrors(schema, { email: { _errors: ["…"] } })`. It shows under that input.
    - About the whole form (e.g. "Solo puedes enviar 3 mensajes por hora."): `returnValidationErrors(schema, { _errors: ["…"] })`. It lands in `form.formState.errors.root`, which the form renders above the submit button.
    - A business error that isn't validation (e.g. not found): `returnServerError("…")` with a Spanish message. It skips `handleServerError` and shows in the error toast.
  - The form: `useHookFormAction(action, zodResolver(schema), { formProps, actionProps })` from `@next-safe-action/adapter-react-hook-form/hooks`, then `onSubmit={handleSubmitWithAction}`. Server field errors land on the matching inputs automatically. Keep next-safe-action's default "formatted" error shape, which is what the adapter maps.
  - Protected actions: once a project has auth, add an `authActionClient = actionClient.use(…)` with a session check in `lib/safe-action.ts`.
- Auth forms are the exception: they submit through the auth library's client (Better Auth is the suggested choice; it isn't installed, since the template doesn't impose auth or a database), and the library's own API route validates on the server. They still use RHF + Zod for feedback. `/login` shows the browser half, and its `onSubmit` is the place a project fills in.
- Every `<form>` gets `method="post"`. RHF submits with JavaScript, so a submit before hydration falls back to the browser default, a `GET` with every field (password included) in the URL. With `method="post"` the fallback posts to the page, which just re-renders. Full JavaScript-free submission (progressive enhancement) would need a different library (e.g. Conform); that's a per-project choice.
  - Exception: report filter forms (`components/report-filters.tsx`) use `method="get"`, because their result *is* a URL (`?inicio=…&fin=…`) and nothing in them is sensitive. Hidden inputs carry the ISO values, so a pre-hydration submit lands on the same URL.
- Error messages are Spanish, written in the schema. Field rules used by more than one form live in `lib/validation.ts` (`nameSchema`, `emailSchema`, `newPasswordSchema`, `confirmPasswordSchema`, `passwordsMatch`): reuse them, and add a rule there once a second form needs it. It's a plain module, so Server Actions can import it. Put the required check before the format check (`.min(1, …).pipe(z.email(…))`) so an empty field says "Ingresa…" rather than "no válido".
- `<form noValidate>`: Zod owns validation, so the browser's own bubbles don't show. Keep `type="email"`, `autoComplete`, etc. for keyboards and password managers.
- Per field: `data-invalid` on `Field`, and `aria-invalid` plus `aria-describedby` pointing at the `FieldError`'s `id` on the input. Render `FieldError` only when invalid.
- Feedback: field errors stay inline (`FieldError`). The submit outcome (success, or a server error with no field) uses `toast.add({ type, title, description })` from `@/components/ui/toast`, which is Base UI's toast. Not Sonner: shadcn uses Sonner for its Radix/React Aria styles. `<Toaster timeout={4000} />` is mounted once in `app/layout.tsx`, so a toast survives navigating between route groups. 4 s is the default; pass `timeout` per toast for longer ones (or `0` when it needs action). Don't show a toast for validation errors (it would repeat the inline ones).
- Passwords: length only, 8–128 (`PASSWORD_MIN`/`PASSWORD_MAX` in `lib/validation.ts`, matching Better Auth's defaults), no required character classes (NIST SP 800-63B). Don't trim them. On new-password fields, show the rule up front as a `FieldDescription` and swap it for the `FieldError` when invalid. Login only checks presence.
- Confirm-password: `z.object({ …, password: newPasswordSchema, confirmPassword: confirmPasswordSchema }).refine(passwordsMatch, passwordsMatchError)`. The error shows under the confirmation, and it's skipped while that field is empty. Give the password `Controller` `rules={{ deps: ["confirmPassword"] }}` so editing either field re-checks the match (after the first submit). `/registro` and `/restablecer` use it.
- `data-invalid` turns everything inside the `Field` red. Elements that aren't part of the error (like the "¿Olvidaste tu contraseña?" link) need `text-foreground`.

## Data screens (reports)

`/reportes/ventas-por-canal`, `/reportes/ventas-por-producto`, `/reportes/ventas-por-categoria` and `/reportes/tendencia-de-ventas` are the reference: a date-range form, then KPIs, charts and a data table, on dummy data. The dummy business is a fictional computer parts and accessories store in Guatemala (branches, online store, corporate and wholesale channels). Brands and part numbers are invented on purpose (no real trademarks), and so is the data: this repo is public. `lib/reports/data/products.json` (`code`, `partNumber`, `description`, `category`, `brand`, cost, price) is meant to seed the future product CRUD.

- **The range lives in the URL** (`?inicio=2026-11-01&fin=2026-11-22`), not in a Server Action. The page reads `searchParams`, validates it with `dateRangeSchema` (`lib/reports/params.ts`), and renders the results in an async Server Component inside `<Suspense key={range}>` with `ReportSkeleton` as fallback. No params → form plus an empty state; an invalid URL → an inline message (expected error, not `error.tsx`). The Next.js docs reserve Server Actions for mutations (they run one at a time), and the URL makes reports linkable, refreshable and back-button friendly.
- `components/report-page.tsx` is the shared frame (title, `ReportFilters`, empty/invalid/results). A new report is a `page.tsx` that passes it a `(range) => <Results range={range} />` render prop, plus its `results.tsx`, chart and table, colocated like `/contacto`.
- **Frame grid:** on `lg`, `ReportPage` is two columns: the vertical filter card (24rem) beside the results' summary. A report's results component returns a **fragment** (`<Suspense>` adds no element, so its children are grid items): `ReportSummary` first (two items: the period line under the form in column 1, and the KPIs spanning column 2 beside both), then cards with `lg:col-span-2`. `ReportSkeleton` has the same shape, so nothing jumps. The filter card keeps its own height (`self-start`), so it looks the same on every viewport, submitted or not.
- **Don't re-key `ReportFilters` (or any client form) from server props to reset it on navigation.** Changing its `key` during the router transition left stale copies mounted (two or three filter cards on the page). It syncs to the URL with `form.reset` in an effect instead.
- **Dates are `YYYY-MM-DD` strings** in form state, the URL and the data layer (`lib/dates.ts`). They become `Date` only inside the calendar and show as DD/MM/YYYY. "Today" uses `APP_TIME_ZONE` (`America/Guatemala`), not the server's zone. Limits: 01/01/2000 to 31/12 of the current year, in `dateRangeSchema` (`lib/validation.ts`), which runs in the form and on the server.
- `DateField` (`components/date-field.tsx`): typed DD/MM/YYYY (also `D/M/YYYY`, `-`/`.` separators and `DDMMYYYY`, since the iOS numeric keypad has no "/") plus a Spanish calendar popover (month/year dropdowns, weeks starting Sunday). Its value is an ISO string, or the raw text when it doesn't parse so the schema can report it.
- **Data seam:** `lib/reports/queries.ts` (`server-only`) generates deterministic numbers from `lib/reports/data/*.json` with a simulated delay. Volume grows about 6% a year (`ANNUAL_GROWTH`, 1 at mid-2026) and follows a Guatemalan electronics calendar (`SEASONALITY`: January back to school, the Semana Santa dip in April, Bono 14 in July, Black Friday in November, aguinaldo in December), so trend and year-over-year charts have a story. All reports share `productDay`, so their sales totals match for the same range. A real project replaces only those function bodies with database queries and keeps the signatures (`DateRange` in, `ReportResult<Row>` out).
- **Formatting:** `lib/format.ts` (`APP_LOCALE` `es-GT`, `APP_CURRENCY` `GTQ`). Tables show amounts without the currency symbol (the header or description names it); KPIs and chart labels use `formatMoney` / `formatMoneyCompact`.
- **Tables:** `components/data-table/` wraps TanStack Table **v9** (`tableFeatures`, `useTable`, `table.FlexRender`; the v8 `get*RowModel` options are gone). Columns come from `createDataTableColumnHelper<Row>()` and set `meta.label` (header and export name) and `meta.align: "right"` for numbers. A column's `footer` fills the totals row (`sumFiltered` sums the rows that pass the search). Built in: accent-insensitive search, sorting, 15/25/50/all rows, pagination, and CSV (UTF-8 BOM, raw numbers) / clipboard (TSV) export of every filtered row. Column definitions hold functions, so they live in a `"use client"` file next to the table.
  - The CSV uses a comma separator and "." decimals, which Excel reads correctly where the decimal mark is "." (Guatemala, Mexico, the US). Where it's "," (e.g. Spain, Argentina, Colombia), Excel expects ";", so change the separator in `lib/csv.ts` if a project targets those locales.
  - "Copiar" uses `navigator.clipboard`, which only works on HTTPS or `localhost`. When testing from a phone over the LAN IP (`ALLOWED_DEV_ORIGINS`) it shows the "No se pudo copiar" toast; that's expected, not a bug.
- **Charts:** shadcn `chart` (Recharts 3). `--chart-1`…`--chart-8` in `app/globals.css` are a categorical palette in fixed order, validated for color-blind separation with separate light and dark steps. Three light steps are under 3:1 on white, so every chart keeps a legend or labels and its table next to it. The order is the color-blind safety mechanism: never reorder it; take the first N slots. More than 8 categories fold into "Otros". Part-to-whole charts (the channel donut) skip green (6) and red (8), which users read as good/bad: they use slots 1–5, 7, then `--chart-plum` (validated for that sequence only, not a 9th series). **Color follows the entity, not its rank:** the donut's `FEATURED_CHANNELS` gives 7 channels a fixed color and place (drawn in that order, never re-sorted by size, so neighbors stay the validated sequence); every other channel folds into "Otros", always last. Changing the range never repaints a channel. "Otros" is always `--chart-other` (neutral gray), never a hue. `--chart-seq-1`…`--chart-seq-10` is an ordinal blue ramp (10 = most; dark mode flips to lighter = more), used on the top-products bars. Its steps are too close to read as values, so it only repeats what length or a label already shows. Bars have 4px rounded corners on every side (`radius={4}`). Stacked columns (the category report) round only each column's outer ends, and a 2px `--card` stroke makes the gap between segments. Text in charts uses text tokens, never the series color. To check a palette change, run the `dataviz` skill's `validate_palette.js` against `--card` in both modes.
- **Chart arsenal:** one form per data job. Donut = part-to-whole (channels). Ranked horizontal bars on the sequential ramp = top N (products). Stacked columns = the category mix over time (categories). The trend report adds three: a line vs. a comparison (this year in `--chart-1`, last year in `--chart-other` gray: the emphasis form), a cumulative area for progress toward a goal (10% wash), and a single line against a threshold (`ReferenceLine`). Line marks are 2px with no dots except on hover and on partial periods (hollow). **Dashes mean goal, forecast or threshold only**, never data or gridlines. One Y axis per chart, never two. Shared pieces: `components/report-chart/periods.ts` (period labels, partial text, the evenly spaced `periodTickInterval`) for every time chart, and `chart-parts.tsx` in the trend report (line keys, tooltip frame, `▲/▼` change).
- **Trend comparisons:** "año anterior" means 364 days earlier, so weekdays line up (a Monday compares to a Monday). Changes compare only the days that count (`priorSalesToDate`), so a partial period is compared like-for-like. The goal (`cumulativeGoal`) is last year's running total × (1 + `TARGET_GROWTH`, 10% in `lib/reports/config.ts`), so it follows seasonality. A real project may load goals from a table instead. The projection continues the current pace vs. the goal (`actual ÷ goal so far`) to the end of the range. It only appears while the range extends past today. `category-colors.ts` in the category report is that report's `FEATURED_CHANNELS`: 7 categories with fixed colors in the part-to-whole sequence, which is also the stack order (bottom to top), with "Otros" always on top. Any category not listed (including ones added later through a product form) goes gray, never a new hue. The table's swatches use the same map. Column size follows the range length (`granularityFor` in `queries.ts`): up to 31 days → day, up to 182 → week, up to 1096 → month, beyond that → year. Report weeks run **Monday to Sunday** (ISO 8601), the same as SQL's `date_trunc('week', …)`, so a real query returns the same columns. The date picker's calendar still shows weeks starting Sunday; that's display only. **Partial periods:** a column the range cuts, or that hasn't finished yet, is drawn lighter (`PARTIAL_OPACITY`), and its tooltip says "Periodo parcial: 3 de 7 días", so a short column isn't read as a bad one. Days with no sales (closed Sundays, holidays) don't make a period partial: they're real days, and the period is just slower. This happens with real data too, not only with the dummy generator. The category and product reports share `productDay`, so their totals match for the same range.
- `hooks/use-media-query.ts` is for details that may change after load (chart axis width), never for whole layouts (CSS breakpoints).

## Language: code in English, UI in Spanish

- Developers work in English: component/function/variable names, files in `components/` and `lib/`, Next.js file conventions, comments.
- End users see Spanish (neutral / Latin American, tú): all visible text, `metadata.title`, sr-only and `title` labels, and URLs. `<html lang="es">`.
- Route folders are Spanish slugs without accents (`/componentes/boton`, `/reportes/ventas-por-canal`). Deliberate English exceptions: `/docs`, and `/login`, which most Spanish-language sites use (often next to `/registro`). Keep auth slugs to one word: no site puts "contraseña" in a URL.
- Files in `components/` are lowercase kebab-case (`logo.tsx`, not `Logo.tsx`). macOS hides casing mismatches, but Linux builds fail on them.
- External links open in a new tab (`target="_blank" rel="noreferrer"`) with an sr-only "(se abre en una pestaña nueva)". See `ExternalLink` in `components/site-footer.tsx`.

## Layout and navigation

- Route groups under a **single root layout**. `app/layout.tsx` holds only `<html>`, fonts, `ThemeProvider`, metadata and viewport. Each group adds its own frame:
  - `app/(main)/layout.tsx`: the site, through `SiteShell` (`components/site-shell.tsx`). New site pages go in `app/(main)/`.
  - `app/(auth)/layout.tsx`: auth pages in a centered card (logo link home + theme toggle, no header, nav or footer). The page is `bg-muted` in light mode so the white card stands out; dark mode keeps `bg-background`. New auth pages go in `app/(auth)/`.
  - Don't give each group its own root layout: navigating between groups would then do a full page reload, and unmatched URLs would need `global-not-found.js`.
- `SiteShell`: `flex min-h-svh flex-col` wraps `SiteHeader`, then `<main className="container-wrapper flex flex-1 flex-col py-8">`, then `SiteFooter`. The `flex-1` keeps the footer at the bottom. `main` is also a flex column, so a page's root can take `flex-1` to fill the space between header and footer (e.g. to center content, as `app/not-found.tsx` does).
- `app/not-found.tsx` stays at the root because it handles unmatched URLs, and it wraps itself in `SiteShell`. Error boundaries live per group (`app/(main)/error.tsx`, `app/(auth)/error.tsx`), both rendering `components/error-view.tsx`, so errors show inside the group's frame. There is no root `app/error.tsx`.
- The `container-wrapper` utility (in `app/globals.css`) sets the shared max width and side padding. Use it for anything that should line up with the header.
- `lib/nav.ts` `mainNav` is the single source for the desktop and mobile menus. An item with `items` becomes a dropdown.
- `isActive(pathname, href, { exact })`: top-level links and dropdown triggers use prefix matching, and links inside a dropdown use `exact: true` (otherwise `/docs` stays lit on every Docs page).
- Desktop (`lg` and up): `components/main-nav.tsx` (NavigationMenu). Below `lg`: `components/mobile-nav.tsx` (Sheet with a Collapsible group per dropdown, chevron right → down). The switch is at `lg`, not `md`, like ui.shadcn.com: at 768px the full menu no longer fits beside the logo and theme toggle, and it grows as projects add items.
- `/prueba-error` is a test route for `app/(main)/error.tsx` (a button crashes the page on purpose). It is intentionally left out of `mainNav`.
- Auth routes (`/login`, `/registro`, `/recuperar` for the forgot-password email, `/restablecer` for setting a new password) are deliberately not in `mainNav` or the header: login isn't required by default. Each project adds its own entry point. Their forms are colocated client components. All four are validated in the browser (see Forms) and none submit anywhere yet: each `onSubmit` shows a placeholder toast and documents the auth-library call that replaces it (see the auth exception under Forms). Don't let them reveal which accounts exist: `/login` failures show one generic message ("Correo o contraseña incorrectos."), and `/recuperar`'s confirmation reads the same whether or not the account exists. `/restablecer` will need the reset token from the emailed link (`?token=…`), read in its `page.tsx`.
- The header's logo + site name link is the only home link, so `mainNav` has no "Inicio" item.
- `components/logo.tsx` must stay an inline SVG (not `<img>`) so it inherits `currentColor` and follows the theme. Next to visible text, pass `aria-hidden`.
- `--success` (light/dark, in `app/globals.css`) is a project token shadcn doesn't ship, for success states (`text-success`). Use it instead of raw greens. The light value is close to the 3:1 minimum on white, so check contrast if it changes.
- The navbar color is the `--header` token in `app/globals.css` (`bg-header`), with light and dark values. Change it there, not on the component.
- On mobile, the menu trigger sits at the far right (after the theme toggle) and the Sheet opens from the right.
- The Sheet header (`box-content h-14 border-b`) mirrors `SiteHeader`'s `h-14` row + `border-b`, so the two dividers line up. Change them together.
- `MobileNav` stays mounted across navigations (it lives in the `(main)` layout), so its Collapsibles are **controlled**. `defaultOpen` triggers a Base UI warning. Open groups reset to the current page's group each time the Sheet opens.

## Health check

`GET /api/health` (`app/api/health/route.ts`) returns `{ "status": "ok" }` with `Cache-Control: no-store`, for load balancers, container platforms (Docker, Kubernetes, Fly.io, Railway…) and uptime monitors. Serverless hosts like Vercel don't need it, but it's harmless.

- It's machine-facing, so it's an English path (exception to the Spanish URL rule). Not `/healthz`: Cloud Run reserves paths ending in `z`.
- **Keep it shallow and silent:** it touches no database or external service (so it can't be used to load the backend) and returns nothing beyond the status (no version, commit, hostname or environment, which would help fingerprint the stack).
- A readiness check that pings dependencies goes on a separate route, protected by a secret header (compared with `crypto.timingSafeEqual`) or reachable only on the internal network, with a short timeout.
- It must stay dynamic: `next build` should list it as `ƒ`, not `○`, or it would answer a cached "ok".
- If a project adds auth via `proxy.ts`, it must not block `/api/health`, or the platform marks every instance as down.
- `logging.incomingRequests.ignore` in `next.config.ts` keeps probes out of the dev request log. Sample it out of traces too if monitoring (Sentry/OpenTelemetry) is added.

## PWA

Plantilla is an **installable** PWA with no service worker: Chromium no longer requires one to install, and offline support is a separate later step (`node_modules/next/dist/docs/01-app/02-guides/offline-support.md`). Guides: `01-app/02-guides/progressive-web-apps.md`, `03-api-reference/03-file-conventions/01-metadata/{manifest,app-icons}.md`.

- Everything uses Next.js metadata file conventions. Don't add `metadata.icons` or hand-written `<link>`/`<meta>` tags (duplicates).
- `public/mark.svg` is the single source for the brand mark. `components/logo.tsx` (in-UI, `currentColor`) and every icon derive from it.
- Icons are generated, not hand-edited, with the `pwa-brand-assets` skill (`--icons-only --tile "#09090b" --bold-sw 56`). The generator lives in the skill, not this repo.
  - `app/favicon.ico` (16/32/48, bold weight), `app/icon.svg` (rounded tile) and `app/apple-icon.png` (180, square, opaque).
  - `public/icons/icon-{192,512}.png` (`any`) and `icon-maskable-{192,512}.png` (`maskable`, ink inside the 40% safe circle). Never `"any maskable"` in one entry, and never SVG in the manifest.
  - When an icon changes, bump its URL in `app/manifest.ts` (`?v=2`): installed Android icons only refresh on a new URL.
- `app/manifest.ts` (served at `/manifest.webmanifest`): Spanish copy, `lang: "es"`, `id`/`start_url`/`scope` `/`, `display: "standalone"`.
- Colors are hex mirrors of `app/globals.css` tokens (manifests and `theme-color` don't reliably take `oklch`). Change them together:
  - manifest `background_color` `#09090b` = dark `--background` = the icon tile, so the launch splash is one surface behind the icon; manifest `theme_color` `#f7f7f7` = light `--header`.
  - `viewport.themeColor` in `app/layout.tsx`: `#f7f7f7` / `#131316` (light/dark `--header`). It follows the OS scheme, not the in-app toggle. `themeColor` in `metadata` is deprecated.
  - Icon tile `#09090b` = dark `--background`.
- `public/screenshots/` (1280×720 wide, 720×1280 narrow) are real captures of `/` for Chrome's richer install dialog. Retake them with agent-browser (`set viewport 1280 720 1` / `360 640 2`, hide `nextjs-portal`) when the home page changes noticeably.
- Stay neutral: no forced install prompt UI. If a project adds auth via `proxy.ts`, it must not block `/manifest.webmanifest`, the icons or the screenshots.
- Verify in Chrome DevTools → Application → Manifest (no "failed to load", installability, maskable preview) and with a real install. Lighthouse no longer has a PWA category.
- Verified: DevTools manifest, macOS Chrome install, iOS home-screen install. **Not verified:** a real Android install (maskable icon, launch splash, richer install dialog with screenshots), and Windows/Linux, where the square `any` icon is shown unmasked.

## Open items

Remove each item here once it's done.

- **`loading.tsx`:** deliberately not added, even now that the reports fetch data. They stream through an explicit `<Suspense>` around the results instead, so the title and form render immediately and stay usable. Add `loading.tsx` per section only where a whole page should show a fallback, never at the app root (a root fallback starts streaming early, so `notFound()` would return 200 instead of 404).
- **`global-error.tsx`:** skipped for now. If added, it renders without the root layout or styles, so it must set `<html lang="es">` and Spanish copy itself.
- **Wide layouts for data screens:** `container-wrapper` caps content at `max-w-7xl` (1280px). Both example reports fit it (wide tables scroll horizontally inside their card). Revisit with the first real screen that needs more width (e.g. a `container-wrapper-wide` utility or a layout per route group).
- **Contact form delivery:** `app/(main)/contacto/actions.ts` validates and returns success but sends nothing. Each project adds its email provider (or storage) and spam protection (rate limit, honeypot or captcha) there.

## Verifying changes

- Use the `next-dev-loop` skill: `/_next/mcp` (`get_compilation_issues`, `get_errors`, `get_routes`) plus `agent-browser`. Also run `npm run typecheck` and `npm run lint`.
- Check mobile at 375px as well as desktop.
- To test from a real phone, set `ALLOWED_DEV_ORIGINS=<this machine's LAN IP>` in `.env.local` (read by `next.config.ts` into `allowedDevOrigins`). `next dev` blocks its `/_next` resources for any other host, so without it the page renders but never hydrates: the theme toggle and mobile menu do nothing. Production builds are unaffected.
- After renaming or moving route folders, a long-running `next dev` can keep stale routes (404s, stale `.next/dev/types/validator.ts`). Restart `next dev`. Don't delete `.next` while it's running.
