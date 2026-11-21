import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

// The site's header + content + footer frame. Used by app/(main)/layout.tsx and
// by app/not-found.tsx (the root 404 renders outside the route groups).
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="container-wrapper flex flex-1 flex-col py-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
