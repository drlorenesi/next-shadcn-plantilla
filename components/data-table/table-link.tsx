import Link from "next/link"
import { cn } from "cn"

/**
 * A link inside a data-table cell (e.g. a code that opens the record). Always
 * underlined: in a dense table, color alone doesn't set a link apart (in dark
 * mode `text-primary` is the same near-white as the cell text), and a link
 * that only shows itself on hover can't be found by scanning the table.
 */
export function TableLink({
  className,
  ...props
}: React.ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "rounded-sm font-medium underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
        className
      )}
      {...props}
    />
  )
}
