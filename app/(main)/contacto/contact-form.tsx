"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { Controller } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

import { sendContactMessage } from "./actions"
import { contactSchema } from "./schema"

export function ContactForm() {
  // The resolver validates in the browser first; only valid input is sent.
  // The action validates again on the server, and any field errors it
  // returns are mapped back onto the matching inputs.
  const { form, action, handleSubmitWithAction, resetFormAndAction } =
    useHookFormAction(sendContactMessage, zodResolver(contactSchema), {
      formProps: { defaultValues: { name: "", email: "", message: "" } },
      actionProps: {
        onSuccess: () => {
          toast.add({
            type: "success",
            title: "Mensaje enviado",
            description: "Te responderemos pronto.",
          })
          resetFormAndAction()
        },
        onError: ({ error }) => {
          // Field errors already show inline; only unexpected errors toast.
          if (error.serverError) {
            toast.add({
              type: "error",
              title: "No se pudo enviar el mensaje",
              description: error.serverError,
            })
          }
        },
      },
    })

  return (
    // method="post": if it's submitted before hydration, the browser posts
    // to the page instead of putting the fields in the URL (default GET).
    <form method="post" noValidate onSubmit={handleSubmitWithAction}>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="name">Nombre</FieldLabel>
              <Input
                {...field}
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
          name="message"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="message">Mensaje</FieldLabel>
              <Textarea
                {...field}
                id="message"
                rows={5}
                className="min-h-32"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "message-error" : undefined
                }
              />
              {fieldState.invalid && (
                <FieldError id="message-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        {/* Form-level errors: the action's root `_errors` (e.g.
            returnValidationErrors(schema, { _errors: [...] })) land in
            errors.root, not on a field. */}
        {form.formState.errors.root && (
          <FieldError errors={[form.formState.errors.root]} />
        )}
        <Field orientation="horizontal">
          <Button type="submit" disabled={action.isPending}>
            {action.isPending && (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            )}
            {action.isPending ? "Enviando…" : "Enviar"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
