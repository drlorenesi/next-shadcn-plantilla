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
export function LoginForm() {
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
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <Link
              href="/recuperar-contrasena"
              className="ml-auto text-sm underline-offset-4 hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <Input
            size="lg"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </Field>
        <Field>
          <Button type="submit" size="xl">
            Iniciar sesión
          </Button>
          <FieldDescription className="text-center">
            ¿No tienes cuenta? <Link href="/registro">Regístrate</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
