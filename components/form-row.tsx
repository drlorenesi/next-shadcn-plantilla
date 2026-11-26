"use client"

import type * as React from "react"

import { Field, FieldContent, FieldLabel } from "@/components/ui/field"

/**
 * One label/value row of a data-entry form: the label beside the control on
 * wide cards, stacked on narrow ones (`Field orientation="responsive"`, which
 * follows the nearest FieldGroup's width, not the viewport). Put the control
 * and its FieldError / FieldDescription in `children`.
 */
export function FormRow({
  label,
  htmlFor,
  invalid,
  children,
}: {
  label: React.ReactNode
  htmlFor?: string
  invalid?: boolean
  children: React.ReactNode
}) {
  return (
    <Field orientation="responsive" data-invalid={invalid || undefined}>
      {/* h-7 matches the control, so the label stays centered on it when an
          error or description grows the content below. */}
      <FieldLabel htmlFor={htmlFor} className="@md/field-group:h-7">
        {label}
      </FieldLabel>
      {/* One flex shorthand: `flex-none` would reset the basis to auto. */}
      <FieldContent className="@md/field-group:flex-[0_0_66%]">
        {children}
      </FieldContent>
    </Field>
  )
}
