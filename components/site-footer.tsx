import { ExternalLink } from "@/components/external-link"

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="container-wrapper flex h-14 items-center justify-between text-xs text-muted-foreground">
        <p>
          Hecho con{" "}
          <ExternalLink href="https://nextjs.org/">Next.js</ExternalLink> y{" "}
          <ExternalLink href="https://ui.shadcn.com/">shadcn/ui</ExternalLink>.
        </p>
        <p>© {new Date().getFullYear()} Plantilla</p>
      </div>
    </footer>
  )
}
