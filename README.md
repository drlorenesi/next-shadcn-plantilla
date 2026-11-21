# Next.js template

This is a Next.js template with shadcn/ui.

## Progressive Web App

The template is an installable PWA: web app manifest (`app/manifest.ts`), app icons generated from `public/mark.svg`, theme color and install screenshots. There is no service worker, so there is no offline support. See the PWA section in [AGENTS.md](AGENTS.md) for the conventions and how to regenerate the icons.

### Testing on a phone

`next dev` only serves its scripts to `localhost`. To open the dev server from a phone on the same network, add your computer's LAN address to `.env.local` and let the dev server restart:

```bash
ALLOWED_DEV_ORIGINS=192.168.1.20
```

Without it the page loads but buttons and menus do nothing. Production builds don't need this.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
