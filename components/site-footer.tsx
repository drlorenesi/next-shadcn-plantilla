function ExternalLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-medium underline underline-offset-4 transition-colors hover:text-foreground"
    >
      {children}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  )
}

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
