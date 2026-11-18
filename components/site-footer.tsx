export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="container-wrapper flex h-14 items-center justify-between text-xs text-muted-foreground">
        <p>Hecho con Next.js y shadcn/ui.</p>
        <p>© {new Date().getFullYear()} Playground</p>
      </div>
    </footer>
  )
}
