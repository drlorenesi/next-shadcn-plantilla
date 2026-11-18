<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project notes

> **Maintaining these notes:** this section (below the Next.js-managed block) is the single place for project context. `CLAUDE.md` only imports this file. When asked to update the project notes, CLAUDE.md, or AGENTS.md, edit here. Never edit inside the `nextjs-agent-rules` markers: `next dev` rewrites that block. Record lasting decisions and conventions, not a changelog (git history covers that).

Playground for a site shell modeled on ui.shadcn.com: sticky header with dropdown nav, theme toggle, padded content, sticky footer, plus placeholder test routes.

## Stack
- Next.js 16.4 (App Router, Turbopack), React 19, Tailwind v4.
- shadcn/ui with style `base-mira`, which is built on **Base UI**, not Radix:
  - Compose with `render={<Link href=… />}`, never `asChild`.
  - A Base UI `Button` that renders a non-button needs `nativeButton={false}`. For links that look like buttons, prefer `<Link className={buttonVariants()}>`.
  - `cn` comes from the `cn` package (shadcn's). `@/lib/utils` re-exports it.
- Add components with `npx shadcn@latest add <name>`. To restyle one, edit its source in `components/ui/` (the shadcn skill rule: `className` is for layout only).

## Language: code in English, UI in Spanish
- Developers work in English: component/function/variable names, files in `components/` and `lib/`, Next.js file conventions, comments.
- End users see Spanish (neutral / Latin American, tú): all visible text, `metadata.title`, sr-only and `title` labels, and URLs. `<html lang="es">`.
- Route folders are Spanish slugs without accents (`/componentes/boton`, `/pagina-larga`). `/docs` stays as is.

## Layout and navigation
- `app/layout.tsx`: `flex min-h-svh flex-col` wraps `SiteHeader`, then `<main className="container-wrapper flex-1">`, then `SiteFooter`. The `flex-1` keeps the footer at the bottom.
- The `container-wrapper` utility (in `app/globals.css`) sets the shared max width and side padding. Use it for anything that should line up with the header.
- `lib/nav.ts` `mainNav` is the single source for the desktop and mobile menus. An item with `items` becomes a dropdown.
- `isActive(pathname, href, { exact })`: top-level links and dropdown triggers use prefix matching, and links inside a dropdown use `exact: true` (otherwise `/docs` stays lit on every Docs page).
- Desktop: `components/main-nav.tsx` (NavigationMenu). Mobile: `components/mobile-nav.tsx` (Sheet with a Collapsible group per dropdown, chevron right → down).
- `MobileNav` stays mounted across navigations (it lives in the root layout), so its Collapsibles are **controlled**. `defaultOpen` triggers a Base UI warning. Open groups reset to the current page's group each time the Sheet opens.

## Verifying changes
- Use the `next-dev-loop` skill: `/_next/mcp` (`get_compilation_issues`, `get_errors`, `get_routes`) plus `agent-browser`. Also run `npm run typecheck` and `npm run lint`.
- Check mobile at 375px as well as desktop.
- After renaming or moving route folders, a long-running `next dev` can keep stale routes (404s, stale `.next/dev/types/validator.ts`). Restart `next dev`. Don't delete `.next` while it's running.
