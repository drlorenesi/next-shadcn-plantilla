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
- Add components with `npx shadcn@latest add <name>`. To restyle one, edit its source in `components/ui/` (the shadcn skill rule: `className` is for layout only).
- Local additions to shadcn sources: `components/ui/button.tsx` has a `header` variant and an `icon-xl` size (site header controls). Re-adding the component overwrites them, so diff before accepting.

## Language: code in English, UI in Spanish
- Developers work in English: component/function/variable names, files in `components/` and `lib/`, Next.js file conventions, comments.
- End users see Spanish (neutral / Latin American, tú): all visible text, `metadata.title`, sr-only and `title` labels, and URLs. `<html lang="es">`.
- Route folders are Spanish slugs without accents (`/componentes/boton`, `/pagina-larga`). `/docs` stays as is.
- Files in `components/` are lowercase kebab-case (`logo.tsx`, not `Logo.tsx`). macOS hides casing mismatches, but Linux builds fail on them.
- External links open in a new tab (`target="_blank" rel="noreferrer"`) with an sr-only "(se abre en una pestaña nueva)". See `ExternalLink` in `components/site-footer.tsx`.

## Layout and navigation
- `app/layout.tsx`: `flex min-h-svh flex-col` wraps `SiteHeader`, then `<main className="container-wrapper flex flex-1 flex-col py-8">`, then `SiteFooter`. The `flex-1` keeps the footer at the bottom. `main` is also a flex column, so a page's root can take `flex-1` to fill the space between header and footer (e.g. to center content, as `app/not-found.tsx` does).
- The `container-wrapper` utility (in `app/globals.css`) sets the shared max width and side padding. Use it for anything that should line up with the header.
- `lib/nav.ts` `mainNav` is the single source for the desktop and mobile menus. An item with `items` becomes a dropdown.
- `isActive(pathname, href, { exact })`: top-level links and dropdown triggers use prefix matching, and links inside a dropdown use `exact: true` (otherwise `/docs` stays lit on every Docs page).
- Desktop: `components/main-nav.tsx` (NavigationMenu). Mobile: `components/mobile-nav.tsx` (Sheet with a Collapsible group per dropdown, chevron right → down).
- `/prueba-error` is a test route for `app/error.tsx` (a button crashes the page on purpose). It is intentionally left out of `mainNav`.
- The header's logo + site name link is the only home link, so `mainNav` has no "Inicio" item.
- `components/logo.tsx` must stay an inline SVG (not `<img>`) so it inherits `currentColor` and follows the theme. Next to visible text, pass `aria-hidden`.
- The navbar color is the `--header` token in `app/globals.css` (`bg-header`), with light and dark values. Change it there, not on the component.
- On mobile, the menu trigger sits at the far right (after the theme toggle) and the Sheet opens from the right.
- The Sheet header (`box-content h-14 border-b`) mirrors `SiteHeader`'s `h-14` row + `border-b`, so the two dividers line up. Change them together.
- `MobileNav` stays mounted across navigations (it lives in the root layout), so its Collapsibles are **controlled**. `defaultOpen` triggers a Base UI warning. Open groups reset to the current page's group each time the Sheet opens.

## PWA (current goal)
Make Plantilla an **installable** PWA. No service worker for now: Chromium browsers no longer require one to install, and offline support is a separate later step (see `node_modules/next/dist/docs/01-app/02-guides/offline-support.md`). Guides: `01-app/02-guides/progressive-web-apps.md`, `03-api-reference/03-file-conventions/01-metadata/{manifest,app-icons}.md`.

Target setup (use Next.js metadata file conventions, not hand-written `<link>`/`<meta>` tags):
- `app/manifest.ts` typed as `MetadataRoute.Manifest` (served at `/manifest.webmanifest`). Fields: `name: "Plantilla"`, `short_name`, Spanish `description`, `lang: "es"`, `id: "/"`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `background_color`, `theme_color`.
- Manifest colors are hex (not `oklch`), matching `--background` and `--header` in `app/globals.css`. Change them together.
- Manifest icons: PNG 192 and 512 with `purpose: "any"`, plus a separate 512 (optionally 192) with `purpose: "maskable"` whose mark sits inside the central 80% safe zone on a solid background. Never `"any maskable"` in one entry. Optional: `screenshots` (`form_factor: "wide"` and narrow) for the richer Chrome install dialog.
- Browser/OS icons in `app/`: keep `favicon.ico` (legacy, 16/32), add `icon.svg` (can use an internal `prefers-color-scheme` media query for dark tabs) and `apple-icon.png` 180×180 with an opaque background (iOS fills transparency with black).
- `export const viewport: Viewport` in `app/layout.tsx` with `themeColor` per `media` (light/dark). `themeColor` in `metadata` is deprecated. It follows the OS scheme, not the in-app theme toggle.
- `metadata.appleWebApp` (`title: "Plantilla"`, `statusBarStyle`) only if needed for iOS; the manifest covers most of it.
- Stay neutral: no forced install prompt UI. If a project later adds auth via `proxy.ts`, it must not block `/manifest.webmanifest` or the icons.
- `components/logo.tsx` refers to a `public/mark.svg` source that isn't in the repo. Icons should be derived from the same mark.
- Verify in Chrome DevTools → Application → Manifest (errors, installability, maskable preview) and with a real install on Android/iOS. Lighthouse no longer has a PWA category.

## Open items
Remove each item here once it's done.
- **PWA:** see the section above. Remove that section's checklist once installability is verified, keeping the lasting conventions.
- **`loading.tsx`:** deliberately not added. Add it per section once a page fetches data, not at the app root (a root fallback starts streaming early, so `notFound()` would return 200 instead of 404).
- **`global-error.tsx`:** skipped for now. If added, it renders without the root layout or styles, so it must set `<html lang="es">` and Spanish copy itself.
- **Prettier cleanup:** 10 files under `app/`, `components/` and `lib/` fail `prettier --check`. Fix them in a dedicated formatting-only commit.

## Verifying changes
- Use the `next-dev-loop` skill: `/_next/mcp` (`get_compilation_issues`, `get_errors`, `get_routes`) plus `agent-browser`. Also run `npm run typecheck` and `npm run lint`.
- Check mobile at 375px as well as desktop.
- After renaming or moving route folders, a long-running `next dev` can keep stale routes (404s, stale `.next/dev/types/validator.ts`). Restart `next dev`. Don't delete `.next` while it's running.
