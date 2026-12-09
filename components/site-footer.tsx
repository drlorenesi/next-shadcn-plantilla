import { ExternalLink } from "@/components/external-link"
import { siteConfig } from "@/lib/site"
import packageJson from "@/package.json"

// Server Component: reading package.json here keeps it out of client bundles.
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="container-wrapper flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 text-xs text-muted-foreground">
        <p>
          Hecho con{" "}
          <ExternalLink href="https://nextjs.org/">Next.js</ExternalLink> y{" "}
          <ExternalLink href="https://ui.shadcn.com/">shadcn/ui</ExternalLink>.
        </p>
        <p className="flex flex-wrap items-center gap-x-2">
          <span>
            © {new Date().getFullYear()} {siteConfig.name}
          </span>
          <span aria-hidden>·</span>
          <span translate="no">
            <span className="sr-only">Versión </span>v{packageJson.version}
          </span>
          {siteConfig.repository && (
            <>
              <span aria-hidden>·</span>
              <ExternalLink href={siteConfig.repository}>GitHub</ExternalLink>
            </>
          )}
        </p>
      </div>
    </footer>
  )
}
