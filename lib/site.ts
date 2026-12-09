// The site's name and description, shown in metadata, the manifest, the
// header, the mobile menu, the auth pages and the footer. Rename the site here.
// Colors live in app/globals.css (and their hex mirrors in app/manifest.ts and
// app/layout.tsx); the mark in public/mark.svg.
export const siteConfig: {
  name: string
  description: string
  /** Source code URL, linked from the footer. Leave it out to hide the link. */
  repository?: string
} = {
  name: "Plantilla",
  description: "Una plantilla de Next.js y shadcn/ui.",
  // plain:remove-start
  repository: "https://github.com/drlorenesi/next-shadcn-plantilla",
  // plain:remove-end
}
