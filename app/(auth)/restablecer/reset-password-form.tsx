"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { PASSWORD_MIN } from "@/lib/validation"

import { resetPasswordSchema, type ResetPasswordValues } from "./schema"

export function ResetPasswordForm() {
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  })

  // Auth forms submit through the auth library's client (e.g. Better Auth's
  // authClient.resetPassword({ newPassword, token })). The token comes from
  // the emailed link as a query param (`?token=…`, or `?error=…` when it's
  // invalid or expired); a project reads it in page.tsx and passes it down.
  // Until then, a valid submit only shows this placeholder toast.
  function onSubmit(values: ResetPasswordValues) {
    void values
    toast.add({
      type: "success",
      title: "Formulario válido",
      description: "Aún no se envía a ningún servidor.",
    })
  }

  return (
    // noValidate + method="post": see login-form.tsx.
    <form method="post" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="password"
          control={form.control}
          // Re-check the confirmation whenever the password changes (after
          // the first submit). Same pattern as registro.
          rules={{ deps: ["confirmPassword"] }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Nueva contraseña</FieldLabel>
              <Input
                {...field}
                size="lg"
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "password-error" : "password-hint"
                }
              />
              {fieldState.invalid ? (
                <FieldError id="password-error" errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="password-hint">
                  Al menos {PASSWORD_MIN} caracteres.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="confirm-password">
                Confirmar contraseña
              </FieldLabel>
              <Input
                {...field}
                size="lg"
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "confirm-password-error" : undefined
                }
              />
              {fieldState.invalid && (
                <FieldError
                  id="confirm-password-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
        <Field>
          <Button
            type="submit"
            size="xl"
            disabled={form.formState.isSubmitting}
          >
            Guardar contraseña
          </Button>
          <FieldDescription className="text-center">
            <Link href="/login">Volver a iniciar sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
