"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { Controller } from "react-hook-form"

import {
  ProductCombobox,
  type ProductOption,
} from "@/components/product-combobox"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"

import { submitDemoOrder } from "./actions"
import { DELIVERY_OPTIONS, orderSchema } from "./schema"

/**
 * Reference wiring for the selection controls inside a Controller: a
 * Combobox (value = product code), a RadioGroup (value = enum) and a
 * Checkbox (boolean), submitted through a Server Action.
 */
export function OrderForm({ products }: { products: ProductOption[] }) {
  const { form, action, handleSubmitWithAction, resetFormAndAction } =
    useHookFormAction(submitDemoOrder, zodResolver(orderSchema), {
      // `delivery` starts unset, so no option is pre-selected.
      formProps: { defaultValues: { product: "", notify: false } },
      actionProps: {
        onSuccess: () => {
          toast.add({
            type: "success",
            title: "Pedido válido",
            description: "Es una demostración: no se guardó nada.",
          })
          resetFormAndAction()
        },
        onError: ({ error }) => {
          if (error.serverError) {
            toast.add({
              type: "error",
              title: "No se pudo enviar el pedido",
              description: error.serverError,
            })
          }
        },
      },
    })

  return (
    // method="post": see contacto/contact-form.tsx.
    <form method="post" noValidate onSubmit={handleSubmitWithAction}>
      <FieldGroup>
        <Controller
          name="product"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="product">Producto</FieldLabel>
              <ProductCombobox
                products={products}
                value={field.value}
                onValueChange={field.onChange}
                ref={field.ref}
                id="product"
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "product-error" : "product-hint"
                }
              />
              {fieldState.invalid ? (
                <FieldError id="product-error" errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="product-hint">
                  Solo productos activos.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        <Controller
          name="delivery"
          control={form.control}
          render={({ field, fieldState }) => (
            // A group of radios is a fieldset; the legend names the group and
            // each option keeps its own label.
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend variant="label">Entrega</FieldLegend>
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={field.onChange}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "delivery-error" : undefined
                }
              >
                {DELIVERY_OPTIONS.map((option, index) => (
                  <Field
                    key={option.value}
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                  >
                    <RadioGroupItem
                      // RHF focuses the first option when the group is invalid.
                      ref={index === 0 ? field.ref : undefined}
                      id={`delivery-${option.value}`}
                      value={option.value}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={`delivery-${option.value}-hint`}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={`delivery-${option.value}`}>
                        {option.label}
                      </FieldLabel>
                      <FieldDescription id={`delivery-${option.value}-hint`}>
                        {option.description}
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                ))}
              </RadioGroup>
              {fieldState.invalid && (
                <FieldError id="delivery-error" errors={[fieldState.error]} />
              )}
            </FieldSet>
          )}
        />
        <Controller
          name="notify"
          control={form.control}
          render={({ field }) => (
            // A yes/no value saved with the form: Checkbox, not Switch.
            <Field orientation="horizontal">
              <Checkbox
                ref={field.ref}
                id="notify"
                checked={field.value}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
              />
              <FieldLabel htmlFor="notify">
                Enviarme la confirmación por correo
              </FieldLabel>
            </Field>
          )}
        />
        {form.formState.errors.root && (
          <FieldError errors={[form.formState.errors.root]} />
        )}
        <Field orientation="horizontal">
          <Button type="submit" disabled={action.isPending}>
            {action.isPending && (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            )}
            {action.isPending ? "Enviando…" : "Enviar pedido"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
