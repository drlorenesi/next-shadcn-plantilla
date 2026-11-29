/**
 * A link to another site: opens in a new tab, and says so to screen readers.
 * Always underlined, so it reads as a link in any color context.
 */
export function ExternalLink({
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
