import type { MetadataRoute } from "next"

import { siteConfig } from "@/lib/site"

// Served at /manifest.webmanifest; Next.js adds the <link rel="manifest"> tag.
// Colors are hex (manifests don't reliably support oklch). Keep them in sync
// with app/globals.css: background_color is the dark --background, which is
// also the icon tile, so the launch splash is one surface; theme_color is the
// light --header.
// When an icon changes, bump its URL (e.g. ?v=2): installed Android icons only
// refresh when the URL changes.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: "es",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#f7f7f7",
    icons: [
      // PNG only: Chromium ignores SVG entries in the manifest.
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // plain:remove-start
    screenshots: [
      // Richer install dialog in Chromium: needs one wide and one narrow capture.
      {
        src: "/screenshots/desktop-1280x720.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: `Página de inicio de ${siteConfig.name} en escritorio`,
      },
      {
        src: "/screenshots/mobile-720x1280.png",
        sizes: "720x1280",
        type: "image/png",
        form_factor: "narrow",
        label: `Página de inicio de ${siteConfig.name} en el celular`,
      },
    ],
    // plain:remove-end
  }
}
