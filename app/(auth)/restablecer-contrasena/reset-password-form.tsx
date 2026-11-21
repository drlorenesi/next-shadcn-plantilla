"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

// Static form for now: preventDefault stops the default GET submit (which
// would put the fields, password included, in the URL). Validation and
// submission come later (react-hook-form, then a server action).
// The reset token (usually a query param from the emailed link) isn't
// handled yet.
export function ResetPasswordForm() {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="password">Nueva contraseña</FieldLabel>
          <Input
            size="lg"
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password">
            Confirmar contraseña
          </FieldLabel>
          <Input
            size="lg"
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
        </Field>
        <Field>
          <Button type="submit" size="xl">
            Guardar contraseña
          </Button>
          <FieldDescription className="text-center">
            <Link href="/iniciar-sesion">Volver a iniciar sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
