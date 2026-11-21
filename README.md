# Next.js template

This is a Next.js template with shadcn/ui.

## Progressive Web App

The template is an installable PWA: web app manifest (`app/manifest.ts`), app icons generated from `public/mark.svg`, theme color and install screenshots. There is no service worker, so there is no offline support. See the PWA section in [AGENTS.md](AGENTS.md) for the conventions and how to regenerate the icons.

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
