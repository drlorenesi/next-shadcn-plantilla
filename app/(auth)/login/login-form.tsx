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

import { loginSchema, type LoginValues } from "./schema"

export function LoginForm() {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  // No submission yet: handleSubmit already calls preventDefault and only
  // runs this once the schema passes. Field errors stay inline (FieldError);
  // the toast is for the submit outcome. Auth forms submit through the auth
  // library's client (e.g. Better Auth's authClient.signIn.email), whose API
  // validates again on the server; replace this placeholder with that call.
  // On failure, show one generic message ("Correo o contraseña
  // incorrectos."), never which of the two was wrong, so the form can't be
  // used to discover accounts.
  function onSubmit(values: LoginValues) {
    void values
    toast.add({
      type: "success",
      title: "Formulario válido",
      description: "Aún no se envía a ningún servidor.",
    })
  }

  return (
    // noValidate: Zod owns validation, so errors show in our Spanish copy
    // instead of the browser's bubbles. type="email" stays for the keyboard.
    // method="post": a submit before hydration must not fall back to the
    // default GET, which would put the password in the URL.
    <form method="post" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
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
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Contraseña</FieldLabel>
                <Link
                  href="/recuperar"
                  className="ml-auto text-sm text-foreground underline-offset-4 hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <Input
                {...field}
                size="lg"
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "password-error" : undefined
                }
              />
              {fieldState.invalid && (
                <FieldError id="password-error" errors={[fieldState.error]} />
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
