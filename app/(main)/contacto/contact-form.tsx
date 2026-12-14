"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { Controller, useWatch } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

import { sendContactMessage } from "./actions"
import { CONTACT_TOPICS, contactSchema, contactTopic } from "./schema"

export function ContactForm() {
  // The resolver validates in the browser first; only valid input is sent.
  // The action validates again on the server, and any field errors it
  // returns are mapped back onto the matching inputs.
  const { form, action, handleSubmitWithAction, resetFormAndAction } =
    useHookFormAction(sendContactMessage, zodResolver(contactSchema), {
      formProps: {
        defaultValues: { name: "", email: "", message: "", website: "" },
      },
      actionProps: {
        onSuccess: ({ data }) => {
          if (data?.sent) {
            toast.add({
              type: "success",
              title: "Gracias por escribirnos",
              description: "Leemos cada mensaje y te responderemos pronto.",
            })
            resetFormAndAction()
            return
          }
          // Valid, but delivery is off (no email set up, or turned off on
          // purpose). Say so, and keep the text so the visitor doesn't lose
          // what they wrote.
          toast.add({
            type: "warning",
            title: "Tu mensaje no se envió",
            description:
              "Por ahora no estamos recibiendo mensajes por este formulario. Tu texto sigue aquí por si quieres guardarlo.",
            timeout: 10000,
          })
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

  // The message's placeholder follows the topic picked.
  const topic = useWatch({ control: form.control, name: "topic" })
  const placeholder = topic
    ? contactTopic(topic).placeholder
    : "Elige un tema y cuéntanos."

  return (
    // method="post": if it's submitted before hydration, the browser posts
    // to the page instead of putting the fields in the URL (default GET).
    <form method="post" noValidate onSubmit={handleSubmitWithAction}>
      <FieldGroup>
        <Controller
          name="topic"
          control={form.control}
          render={({ field, fieldState }) => (
            // A group of radios is a fieldset; the legend names the group and
            // each option keeps its own label (see /bloques' order form).
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend variant="label">Tema</FieldLegend>
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={field.onChange}
                className="sm:grid-cols-2"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "topic-error" : undefined
                }
              >
                {CONTACT_TOPICS.map((option, index) => (
                  <Field
                    key={option.value}
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                  >
                    <RadioGroupItem
                      // RHF focuses the first option when the group is invalid.
                      ref={index === 0 ? field.ref : undefined}
                      id={`topic-${option.value}`}
                      value={option.value}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={`topic-${option.value}-hint`}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={`topic-${option.value}`}>
                        {option.label}
                      </FieldLabel>
                      <FieldDescription id={`topic-${option.value}-hint`}>
                        {option.description}
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                ))}
              </RadioGroup>
              {fieldState.invalid && (
                <FieldError id="topic-error" errors={[fieldState.error]} />
              )}
            </FieldSet>
          )}
        />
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
                placeholder={placeholder}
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
        {/* Trap field for bots (honeypot): off-screen, hidden from screen
            readers and skipped by Tab, so people never fill it in. Bots fill
            in every field; a value makes the server drop the message. Not
            display:none, which many bots know to skip. */}
        <div
          aria-hidden="true"
          className="absolute -left-[10000px] size-px overflow-hidden"
        >
          <label htmlFor="website">Sitio web (no llenes este campo)</label>
          <input
            id="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...form.register("website")}
          />
        </div>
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
