import type * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Read-only label/value rows: the counterpart of `FormRow` for detail views.
 * Same layout: the label beside the value once the list is 28rem wide
 * (a container query, so it follows the card or column, not the viewport),
 * stacked below that.
 */
export function DescriptionList({
  className,
  ...props
}: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="description-list"
      className={cn(
        "@container/description-list flex flex-col gap-3 text-xs/relaxed",
        className
      )}
      {...props}
    />
  )
}

export function DescriptionItem({
  label,
  children,
  className,
}: {
  label: React.ReactNode
  children: React.ReactNode
  /** Layout only. */
  className?: string
}) {
  return (
    // A <div> around each <dt>/<dd> pair is valid HTML inside a <dl>.
    <div
      data-slot="description-item"
      className={cn(
        "flex flex-col gap-0.5 @md/description-list:flex-row @md/description-list:gap-2",
        className
      )}
    >
      <dt className="font-medium text-muted-foreground @md/description-list:flex-auto">
        {label}
      </dt>
      {/* Same 66% value column as FormRow, so a detail view and its edit
          form line up. */}
      <dd className="min-w-0 wrap-break-word @md/description-list:flex-[0_0_66%]">
        {children}
      </dd>
    </div>
  )
}
