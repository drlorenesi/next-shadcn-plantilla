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
export function RegisterForm() {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Nombre</FieldLabel>
          <Input size="lg" id="name" name="name" autoComplete="name" required />
        </Field>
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
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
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
            Crear cuenta
          </Button>
          <FieldDescription className="text-center">
            ¿Ya tienes cuenta? <Link href="/iniciar-sesion">Inicia sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
