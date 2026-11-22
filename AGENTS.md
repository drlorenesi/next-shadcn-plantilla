<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project notes

> **Maintaining these notes:** this section (below the Next.js-managed block) is the single place for project context. `CLAUDE.md` only imports this file. When asked to update the project notes, CLAUDE.md, or AGENTS.md, edit here. Never edit inside the `nextjs-agent-rules` markers: `next dev` rewrites that block. Record lasting decisions and conventions, not a changelog (git history covers that).

Playground for a site shell modeled on ui.shadcn.com: sticky header with dropdown nav, theme toggle, padded content, sticky footer, plus placeholder test routes.

The site's name is **Plantilla** (metadata, header, mobile menu, footer). "Playground" refers only to this repo.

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
- `next.config.ts` sends two neutral headers on every route (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`). `X-Frame-Options`/`frame-ancestors` is left out on purpose: whether the site can be embedded is each project's choice.
- Local additions to shadcn sources. Re-adding a component overwrites them, so diff before accepting:
  - `button.tsx`: a `header` variant and an `icon-xl` size (site header controls), plus an `xl` size (h-9, text-sm).
  - `input.tsx`: 16px text below `md` (stops iOS Safari zooming on focus) and a `size="lg"` variant (h-9). This `size` replaces the native input attribute.
  - `card.tsx`: `size="lg"` (24px spacing, text-sm). Inside it, `label.tsx` and `field.tsx` scale up their text and gaps via `group-data-[size=lg]/card` (`FieldError` included).
  - `toast.tsx`: Spanish `aria-label`s on the close button ("Cerrar notificación") and the viewport ("Notificaciones"); the success icon uses `text-success`. Adding it also asks for `button`: decline that overwrite.
  - These sizes match login-01's new-york-v4 sizing. See "Density" above for when to use them.

## Forms
- React Hook Form + Zod (`zodResolver`), rendered with shadcn's `Field` components and RHF's `Controller`, following ui.shadcn.com/docs/forms/react-hook-form. The `base-mira` registry has no `Form` wrapper (`shadcn add form` adds nothing), so don't add one. `/login` is the reference implementation.
- The schema lives in its own colocated `schema.ts`, not in the `"use client"` form, so a server action can import it and re-validate.
- Error messages are Spanish, written per field in the schema. Put the required check before the format check (`.min(1, …).pipe(z.email(…))`) so an empty field says "Ingresa…" rather than "no válido".
- `<form noValidate>`: Zod owns validation, so the browser's own bubbles don't show. Keep `type="email"`, `autoComplete`, etc. for keyboards and password managers.
- Per field: `data-invalid` on `Field`, and `aria-invalid` plus `aria-describedby` pointing at the `FieldError`'s `id` on the input. Render `FieldError` only when invalid.
- Feedback: field errors stay inline (`FieldError`). The submit outcome (success, or a server error with no field) uses `toast.add({ type, title, description })` from `@/components/ui/toast`, which is Base UI's toast. Not Sonner: shadcn uses Sonner for its Radix/React Aria styles. `<Toaster timeout={4000} />` is mounted once in `app/layout.tsx`, so a toast survives navigating between route groups. 4 s is the default; pass `timeout` per toast for longer ones (or `0` when it needs action). Don't show a toast for validation errors (it would repeat the inline ones).
- `data-invalid` turns everything inside the `Field` red. Elements that aren't part of the error (like the "¿Olvidaste tu contraseña?" link) need `text-foreground`.

## Language: code in English, UI in Spanish
- Developers work in English: component/function/variable names, files in `components/` and `lib/`, Next.js file conventions, comments.
- End users see Spanish (neutral / Latin American, tú): all visible text, `metadata.title`, sr-only and `title` labels, and URLs. `<html lang="es">`.
- Route folders are Spanish slugs without accents (`/componentes/boton`, `/pagina-larga`). Deliberate English exceptions: `/docs`, and `/login`, which most Spanish-language sites use (often next to `/registro`). Keep auth slugs to one word: no site puts "contraseña" in a URL.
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
- Desktop: `components/main-nav.tsx` (NavigationMenu). Mobile: `components/mobile-nav.tsx` (Sheet with a Collapsible group per dropdown, chevron right → down).
- `/prueba-error` is a test route for `app/(main)/error.tsx` (a button crashes the page on purpose). It is intentionally left out of `mainNav`.
- Auth routes (`/login`, `/registro`, `/recuperar` for the forgot-password email, `/restablecer` for setting a new password) are deliberately not in `mainNav` or the header: login isn't required by default. Each project adds its own entry point. Their forms are colocated client components. `/login` is validated (see Forms); the others only `preventDefault()` for now. None submit anywhere yet.
- The header's logo + site name link is the only home link, so `mainNav` has no "Inicio" item.
- `components/logo.tsx` must stay an inline SVG (not `<img>`) so it inherits `currentColor` and follows the theme. Next to visible text, pass `aria-hidden`.
- `--success` (light/dark, in `app/globals.css`) is a project token shadcn doesn't ship, for success states (`text-success`). Use it instead of raw greens. The light value is close to the 3:1 minimum on white, so check contrast if it changes.
- The navbar color is the `--header` token in `app/globals.css` (`bg-header`), with light and dark values. Change it there, not on the component.
- On mobile, the menu trigger sits at the far right (after the theme toggle) and the Sheet opens from the right.
- The Sheet header (`box-content h-14 border-b`) mirrors `SiteHeader`'s `h-14` row + `border-b`, so the two dividers line up. Change them together.
- `MobileNav` stays mounted across navigations (it lives in the `(main)` layout), so its Collapsibles are **controlled**. `defaultOpen` triggers a Base UI warning. Open groups reset to the current page's group each time the Sheet opens.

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
- **`loading.tsx`:** deliberately not added. Add it per section once a page fetches data, not at the app root (a root fallback starts streaming early, so `notFound()` would return 200 instead of 404).
- **`global-error.tsx`:** skipped for now. If added, it renders without the root layout or styles, so it must set `<html lang="es">` and Spanish copy itself.
- **Wide layouts for data screens:** `container-wrapper` caps content at `max-w-7xl` (1280px). Data-heavy routes will likely want a full-width or wider variant (e.g. a `container-wrapper-wide` utility or a layout per route group). Decide when the first real data screen is built, not before.
- **Prettier cleanup:** 10 files under `app/`, `components/` and `lib/` fail `prettier --check`. Fix them in a dedicated formatting-only commit.

## Verifying changes
- Use the `next-dev-loop` skill: `/_next/mcp` (`get_compilation_issues`, `get_errors`, `get_routes`) plus `agent-browser`. Also run `npm run typecheck` and `npm run lint`.
- Check mobile at 375px as well as desktop.
- To test from a real phone, set `ALLOWED_DEV_ORIGINS=<this machine's LAN IP>` in `.env.local` (read by `next.config.ts` into `allowedDevOrigins`). `next dev` blocks its `/_next` resources for any other host, so without it the page renders but never hydrates: the theme toggle and mobile menu do nothing. Production builds are unaffected.
- After renaming or moving route folders, a long-running `next dev` can keep stale routes (404s, stale `.next/dev/types/validator.ts`). Restart `next dev`. Don't delete `.next` while it's running.
