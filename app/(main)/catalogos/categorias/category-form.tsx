"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { useRouter } from "next/navigation"
import { Controller } from "react-hook-form"

import { BackButton } from "@/components/back-button"
import { FormRow } from "@/components/form-row"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import type { Category } from "@/data/categories"
import { ratioToPercentText } from "@/lib/pricing"

import { createCategoryAction, updateCategoryAction } from "./actions"
import { categorySchema, type CategoryValues } from "./schema"

const LIST = "/catalogos/categorias"

/** Creates a category, or edits `category` when it's given. */
export function CategoryForm({ category }: { category?: Category }) {
  const router = useRouter()
  const editing = category !== undefined

  const { form, action, handleSubmitWithAction } = useHookFormAction(
    // Same schema for both; when editing, the action uses the bound code.
    editing
      ? updateCategoryAction.bind(null, category.code)
      : createCategoryAction,
    zodResolver(categorySchema),
    {
      formProps: {
        defaultValues: {
          code: category?.code ?? "",
          name: category?.name ?? "",
          targetMargin: category
            ? ratioToPercentText(category.targetMargin)
            : "",
        } satisfies CategoryValues,
      },
      actionProps: {
        onSuccess: ({ data, input }) => {
          toast.add({
            type: "success",
            title: editing ? "Categoría actualizada" : "Categoría creada",
            description: `${input.name} (${data?.code}).`,
          })
          if (editing) form.reset(input)
          else router.push(LIST)
        },
        onError: ({ error }) => {
          // Field errors already show inline; only unexpected errors toast.
          if (error.serverError) {
            toast.add({
              type: "error",
              title: "No se pudo guardar la categoría",
              description: error.serverError,
            })
          }
        },
      },
    }
  )

  return (
    <Card>
      <CardContent>
        {/* method="post": if it's submitted before hydration, the browser
            posts to the page instead of putting the fields in the URL. */}
        <form method="post" noValidate onSubmit={handleSubmitWithAction}>
          <FieldGroup>
            <Controller
              name="code"
              control={form.control}
              render={({ field, fieldState }) => (
                <FormRow
                  label="Código"
                  htmlFor="code"
                  invalid={fieldState.invalid}
                >
                  <Input
                    {...field}
                    id="code"
                    // The code is the key: set once, then fixed (products
                    // and reports refer to it).
                    readOnly={editing}
                    autoComplete="off"
                    autoCapitalize="characters"
                    className="font-mono uppercase read-only:text-muted-foreground"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? "code-error" : "code-hint"
                    }
                  />
                  {fieldState.invalid ? (
                    <FieldError id="code-error" errors={[fieldState.error]} />
                  ) : (
                    <FieldDescription id="code-hint">
                      {editing
                        ? "El código no se puede cambiar."
                        : "De 2 a 6 letras o números. No se puede cambiar después."}
                    </FieldDescription>
                  )}
                </FormRow>
              )}
            />
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <FormRow
                  label="Nombre"
                  htmlFor="name"
                  invalid={fieldState.invalid}
                >
                  <Input
                    {...field}
                    id="name"
                    autoComplete="off"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? "name-error" : undefined
                    }
                  />
                  {fieldState.invalid && (
                    <FieldError id="name-error" errors={[fieldState.error]} />
                  )}
                </FormRow>
              )}
            />
            <Controller
              name="targetMargin"
              control={form.control}
              render={({ field, fieldState }) => (
                <FormRow
                  label="Margen meta"
                  htmlFor="targetMargin"
                  invalid={fieldState.invalid}
                >
                  <InputGroup>
                    <InputGroupInput
                      {...field}
                      id="targetMargin"
                      inputMode="decimal"
                      autoComplete="off"
                      className="text-right tabular-nums"
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid
                          ? "targetMargin-error"
                          : "targetMargin-hint"
                      }
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>%</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {fieldState.invalid ? (
                    <FieldError
                      id="targetMargin-error"
                      errors={[fieldState.error]}
                    />
                  ) : (
                    <FieldDescription id="targetMargin-hint">
                      Margen sobre precio. Los productos con precio &ldquo;por
                      categoría&rdquo; lo usan para calcular su precio.
                    </FieldDescription>
                  )}
                </FormRow>
              )}
            />
            {/* Form-level errors from the action's root `_errors`. */}
            {form.formState.errors.root && (
              <FieldError errors={[form.formState.errors.root]} />
            )}
            <Field orientation="horizontal" className="justify-end">
              <BackButton fallback={LIST} />
              <Button type="submit" disabled={action.isPending}>
                {action.isPending && (
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                )}
                {action.isPending
                  ? "Guardando…"
                  : editing
                    ? "Guardar"
                    : "Crear categoría"}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
