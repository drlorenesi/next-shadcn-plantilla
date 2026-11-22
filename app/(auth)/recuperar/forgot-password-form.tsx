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

import { forgotPasswordSchema, type ForgotPasswordValues } from "./schema"

export function ForgotPasswordForm() {
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  // Auth forms submit through the auth library's client (e.g. Better Auth's
  // authClient.requestPasswordReset, with redirectTo pointing at
  // /restablecer). Until a project adds one, a valid submit only shows this
  // placeholder toast. The real message must read the same whether or not
  // the account exists, e.g. "Si hay una cuenta con ese correo, te
  // enviaremos un enlace.", so the form can't be used to discover accounts.
  function onSubmit(values: ForgotPasswordValues) {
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
        <Field>
          <Button
            type="submit"
            size="xl"
            disabled={form.formState.isSubmitting}
          >
            Enviar enlace
          </Button>
          <FieldDescription className="text-center">
            <Link href="/login">Volver a iniciar sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
