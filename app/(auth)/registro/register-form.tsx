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

import { registerSchema, type RegisterValues } from "./schema"

export function RegisterForm() {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  })

  // Auth forms submit through the auth library's client (e.g. Better Auth's
  // authClient.signUp.email), whose API validates again on the server. Until
  // a project adds one, a valid submit only shows this placeholder toast.
  function onSubmit(values: RegisterValues) {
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
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="name">Nombre</FieldLabel>
              <Input
                {...field}
                size="lg"
                id="name"
                autoComplete="name"
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? "name-error" : undefined}
              />
              {fieldState.invalid && (
                <FieldError id="name-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
              <Input
                {...field}
                size="lg"
                id="email"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "email-error" : undefined
                }
              />
              {fieldState.invalid && (
                <FieldError id="email-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          // Re-check the confirmation whenever the password changes (after
          // the first submit), so "no coinciden" clears or appears right away.
          rules={{ deps: ["confirmPassword"] }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Contraseña</FieldLabel>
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
              {/* The rule up front, replaced by the error when it fails. */}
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
            Crear cuenta
          </Button>
          <FieldDescription className="text-center">
            ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
