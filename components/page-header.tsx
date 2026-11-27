import type * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A page's title block: optional breadcrumb and eyebrow (a code, a badge)
 * above the h1, a description below it, and actions on the right (they wrap
 * under the text on narrow screens). Every page has exactly one, as its
 * first child.
 */
export function PageHeader({
  title,
  description,
  breadcrumb,
  eyebrow,
  actions,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  /** A `PageBreadcrumb`. */
  breadcrumb?: React.ReactNode
  /** Small line above the title, e.g. a record's code and status badge. */
  eyebrow?: React.ReactNode
  /** Buttons or links, e.g. "Nuevo producto". */
  actions?: React.ReactNode
  /** Layout only (e.g. a max width). */
  className?: string
}) {
  return (
    <div
      data-slot="page-header"
      className={cn("flex flex-col gap-3", className)}
    >
      {breadcrumb}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          {eyebrow && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {eyebrow}
            </div>
          )}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </div>
  )
}
