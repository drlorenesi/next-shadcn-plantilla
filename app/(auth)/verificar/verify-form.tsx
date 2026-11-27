"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { toast } from "@/components/ui/toast"

import { CODE_LENGTH, verifySchema, type VerifyValues } from "./schema"

export function VerifyForm() {
  const form = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { code: "" },
  })

  // Auth forms submit through the auth library's client, e.g. Better Auth's
  // authClient.emailOtp.verifyEmail({ email, otp }) or
  // authClient.twoFactor.verifyOtp({ code }). Until a project adds one, a
  // valid submit only shows this placeholder toast. A wrong or expired code
  // should come back as one generic message ("El código no es válido o ya
  // venció."), and the library's server rate-limits attempts.
  function onSubmit(values: VerifyValues) {
    void values
    toast.add({
      type: "success",
      title: "Formulario válido",
      description: "Aún no se envía a ningún servidor.",
    })
  }

  // Placeholder: e.g. authClient.emailOtp.sendVerificationOtp({ email, type }).
  function resend() {
    toast.add({
      title: "Código reenviado",
      description: "Aún no se envía a ningún servidor.",
    })
  }

  const submit = form.handleSubmit(onSubmit)

  return (
    // noValidate + method="post": see login-form.tsx.
    <form method="post" noValidate onSubmit={submit}>
      <FieldGroup>
        <Controller
          name="code"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="code">Código de verificación</FieldLabel>
              <InputOTP
                ref={field.ref}
                id="code"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                // Submits as soon as the last digit is typed or pasted.
                onComplete={() => submit()}
                maxLength={CODE_LENGTH}
                pattern={REGEXP_ONLY_DIGITS}
                // Lets iOS and Android offer the code from the message.
                autoComplete="one-time-code"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "code-error" : "code-hint"
                }
              >
                <InputOTPGroup>
                  {Array.from({ length: CODE_LENGTH }, (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      aria-invalid={fieldState.invalid}
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {fieldState.invalid ? (
                <FieldError id="code-error" errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="code-hint">
                  Vence en 10 minutos.
                </FieldDescription>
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
            Verificar
          </Button>
          <FieldDescription className="text-center">
            ¿No te llegó?{" "}
            <button
              type="button"
              onClick={resend}
              className="underline underline-offset-4 hover:text-foreground"
            >
              Reenviar código
            </button>
            {" · "}
            <Link href="/login">Volver a iniciar sesión</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
