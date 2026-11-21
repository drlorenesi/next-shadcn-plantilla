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
export function ForgotPasswordForm() {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
          <Input
            size="lg"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            required
          />
        </Field>
        <Field>
          <Button type="submit" size="xl">
            Enviar enlace
          </Button>
          <FieldDescription className="text-center">
            <Link href="/iniciar-sesion">Volver a iniciar sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
