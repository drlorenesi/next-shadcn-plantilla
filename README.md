# Next.js template

This is a Next.js template with shadcn/ui.

## Getting started

You need Node.js 20.9 or later (Next.js 16's minimum).

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

No environment variables are required. `.env.local` is optional and git-ignored. For now it's only used for `ALLOWED_DEV_ORIGINS` (see [Testing on a phone](#testing-on-a-phone)).

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server (Turbopack) |
| `npm run build` | Creates a production build |
| `npm run start` | Serves the production build (run `build` first) |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Type-checks with TypeScript, without emitting files |
| `npm run format` | Formats every `.ts`/`.tsx` file with Prettier |

Before committing, run `npm run typecheck` and `npm run lint`.

### Where things live

- `app/(main)/`: site pages, wrapped in the header, nav and footer.
- `app/(auth)/`: auth pages, shown as a centered card.
- `components/ui/`: shadcn/ui components. `components/`: the site's own components.
- `lib/`: shared code: navigation (`nav.ts`), form rules (`validation.ts`), the Server Action client (`safe-action.ts`).

The site's visible text is in Spanish; code and comments are in English. [AGENTS.md](AGENTS.md) holds the project's conventions. It's written for AI coding agents, but it's the most complete reference for people too.

## Progressive Web App

The template is an installable PWA: web app manifest (`app/manifest.ts`), app icons generated from `public/mark.svg`, theme color and install screenshots. There is no service worker, so there is no offline support. See the PWA section in [AGENTS.md](AGENTS.md) for the conventions and how to regenerate the icons.

### Testing on a phone

`next dev` only serves its scripts to `localhost`. To open the dev server from a phone on the same network, add your computer's LAN address to `.env.local` and let the dev server restart:

```bash
ALLOWED_DEV_ORIGINS=192.168.1.20
```

Without it the page loads but buttons and menus do nothing. Production builds don't need this.

## Forms

Forms use [React Hook Form](https://react-hook-form.com) and [Zod](https://zod.dev) for instant feedback in the browser. Every submission is validated again on the server, because browser checks can be bypassed.

- **Forms that call your own server code** use Server Actions through [next-safe-action](https://next-safe-action.dev). The server re-checks the input against the same Zod schema. `/contacto` is the working example: `schema.ts`, `actions.ts` and the form component sit side by side in `app/(main)/contacto/`.
- **Auth forms** (`/login`, `/registro`, `/recuperar`, `/restablecer`) validate in the browser but don't submit anywhere yet. They're meant to call your auth library ([Better Auth](https://better-auth.com) is the suggested choice), whose own API validates on the server. Each form's `onSubmit` is the one place to fill in.
- Field rules used by more than one form (name, email, password) live in `lib/validation.ts`.
- Field errors show under each input. The outcome of a submit (success or a server error) shows in a toast.

Before going live, wire up these pieces:

- **Contact form:** `app/(main)/contacto/actions.ts` validates and returns success but sends nothing. Add your email provider (or storage) and spam protection (rate limiting, a honeypot or a captcha).
- **Auth:** replace each auth form's placeholder `onSubmit` with your auth library's call. `/restablecer` also needs the reset token from the emailed link.

The full conventions are in the Forms section of [AGENTS.md](AGENTS.md).

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

Some components in `components/ui/` have local changes, such as extra sizes, Spanish labels and mobile font sizes. Re-adding one of them, or adding a component that depends on it, overwrites those changes. Decline the overwrite prompt, or compare first with `--diff`. AGENTS.md lists which files are changed.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
