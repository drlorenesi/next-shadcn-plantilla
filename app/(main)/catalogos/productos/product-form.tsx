"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { useRouter } from "next/navigation"
import { Controller, useWatch } from "react-hook-form"

import { BackButton } from "@/components/back-button"
import { FormRow } from "@/components/form-row"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import type { Product } from "@/data/products"
import { formatMoney, formatPercent } from "@/lib/format"
import {
  PRICING_METHOD_LABELS,
  PRICING_METHODS,
  ROUNDING_LABELS,
  ROUNDINGS,
  calculatePrice,
  marginOf,
  ratioToPercentText,
  withVat,
} from "@/lib/pricing"

import { createProductAction, updateProductAction } from "./actions"
import { productSchema, type ProductValues } from "./schema"

type CategoryOption = { code: string; name: string; targetMargin: number }
type TextField = "partNumber" | "description" | "brand"
type SelectFieldName = "categoryCode" | "pricingMethod" | "rounding"

const LIST = "/catalogos/productos"

const EMPTY: ProductValues = {
  code: "",
  unitCost: "",
  partNumber: "",
  description: "",
  categoryCode: "",
  brand: "",
  // New products start active; the status shows only when editing.
  status: "active",
  pricingMethod: "category",
  rate: "",
  rounding: "unit",
}

function toValues(product: Product): ProductValues {
  return {
    code: product.code,
    unitCost: product.unitCost.toFixed(2),
    partNumber: product.partNumber,
    description: product.description,
    categoryCode: product.categoryCode,
    brand: product.brand,
    status: product.status,
    pricingMethod: product.pricing.method,
    rate:
      product.pricing.rate === null
        ? ""
        : ratioToPercentText(product.pricing.rate),
    rounding: product.pricing.rounding,
  }
}

const methodItems = PRICING_METHODS.map((value) => ({
  value,
  label: PRICING_METHOD_LABELS[value],
}))
const roundingItems = ROUNDINGS.map((value) => ({
  value,
  label: ROUNDING_LABELS[value],
}))

/**
 * Creates a product, or edits `product` when it's given. The code and the
 * starting cost are typed only when creating.
 */
export function ProductForm({
  product,
  categories,
  brands,
  nextCodes = {},
}: {
  product?: Product
  categories: CategoryOption[]
  brands: string[]
  /** Suggested code per category, for a new product (see getNextProductCodes). */
  nextCodes?: Record<string, string>
}) {
  const router = useRouter()
  const editing = product !== undefined

  const { form, action, handleSubmitWithAction } = useHookFormAction(
    // Same schema for both; when editing, the action uses the bound code.
    editing
      ? updateProductAction.bind(null, product.code)
      : createProductAction,
    zodResolver(productSchema),
    {
      formProps: { defaultValues: editing ? toValues(product) : EMPTY },
      actionProps: {
        onSuccess: ({ data, input }) => {
          toast.add({
            type: "success",
            title: editing ? "Producto actualizado" : "Producto creado",
            description: editing
              ? `Se guardaron los cambios de ${data?.code}.`
              : `${data?.code}: ${input.description}`,
          })
          // Editing: the saved values become the new baseline (clears
          // isDirty). Creating: back to the list, which now includes it.
          if (editing) form.reset(input)
          else router.push(LIST)
        },
        onError: ({ error }) => {
          // Field errors already show inline; only unexpected errors toast.
          if (error.serverError) {
            toast.add({
              type: "error",
              title: "No se pudo guardar el producto",
              description: error.serverError,
            })
          }
        },
      },
    }
  )

  const [categoryCode, pricingMethod, rate, rounding, unitCostText] = useWatch({
    control: form.control,
    name: ["categoryCode", "pricingMethod", "rate", "rounding", "unitCost"],
  })
  const category = categories.find((item) => item.code === categoryCode)
  const categoryItems = categories.map((item) => ({
    value: item.code,
    label: item.name,
  }))

  // Live preview with the same function the server uses for the stored price.
  // Hidden while the cost or the percentage can't be calculated yet.
  const unitCost = editing
    ? product.unitCost
    : /^\d{1,7}(\.\d{1,2})?$/.test(unitCostText) && Number(unitCostText) > 0
      ? Number(unitCostText)
      : null
  const rateValid =
    pricingMethod === "category" ||
    (/^\d{1,3}(\.\d)?$/.test(rate) &&
      (pricingMethod === "markup" || Number(rate) < 90))
  const price =
    category && rateValid && unitCost !== null
      ? calculatePrice(
          unitCost,
          {
            method: pricingMethod,
            rate: pricingMethod === "category" ? null : Number(rate) / 100,
            rounding,
          },
          category.targetMargin
        )
      : null
  const margin =
    price === null || unitCost === null ? null : marginOf(unitCost, price)

  function textField(name: TextField, label: string, list?: string[]) {
    const errorId = `${name}-error`
    return (
      <Controller
        name={name}
        control={form.control}
        render={({ field, fieldState }) => (
          <FormRow label={label} htmlFor={name} invalid={fieldState.invalid}>
            <Input
              {...field}
              id={name}
              list={list ? `${name}-options` : undefined}
              autoComplete="off"
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.invalid ? errorId : undefined}
            />
            {list && (
              <datalist id={`${name}-options`}>
                {list.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            )}
            {fieldState.invalid && (
              <FieldError id={errorId} errors={[fieldState.error]} />
            )}
          </FormRow>
        )}
      />
    )
  }

  function selectField(
    name: SelectFieldName,
    label: string,
    items: { value: string; label: string }[],
    onChange?: (value: string) => void,
    hint?: { id: string; text: string }
  ) {
    const errorId = `${name}-error`
    return (
      <Controller
        name={name}
        control={form.control}
        render={({ field, fieldState }) => (
          <FormRow label={label} htmlFor={name} invalid={fieldState.invalid}>
            <Select
              items={items}
              // null shows the placeholder (a new product has no category yet).
              value={field.value || null}
              onValueChange={(value) => {
                if (value === null) return
                field.onChange(value)
                onChange?.(value)
              }}
            >
              <SelectTrigger
                ref={field.ref}
                id={name}
                className="w-full"
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? errorId : hint?.id}
              >
                <SelectValue placeholder="Elige una opción" />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid ? (
              <FieldError id={errorId} errors={[fieldState.error]} />
            ) : (
              hint && (
                <FieldDescription id={hint.id}>{hint.text}</FieldDescription>
              )
            )}
          </FormRow>
        )}
      />
    )
  }

  return (
    <Card>
      <CardContent>
        {/* method="post": if it's submitted before hydration, the browser
            posts to the page instead of putting the fields in the URL. */}
        <form method="post" noValidate onSubmit={handleSubmitWithAction}>
          <FieldGroup>
            {/* Two sections side by side from lg; stacked below. Each
                FormRow's container query follows its own column's width. */}
            <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-x-10">
              <FieldSet>
                <FieldLegend>Datos generales</FieldLegend>
                <FieldGroup>
                  {/* Creating: category first, so it can suggest the code. */}
                  {!editing &&
                    selectField(
                      "categoryCode",
                      "Categoría",
                      categoryItems,
                      (code) => {
                        // Replace the code only while it's empty or one we
                        // suggested, never one the user typed.
                        const current = form.getValues("code")
                        const suggested = Object.values(nextCodes)
                        if (!current || suggested.includes(current)) {
                          form.setValue("code", nextCodes[code] ?? "", {
                            shouldValidate: form.formState.isSubmitted,
                          })
                        }
                      }
                    )}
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
                          // The code is the key: set once, then fixed (sales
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
                          <FieldError
                            id="code-error"
                            errors={[fieldState.error]}
                          />
                        ) : (
                          <FieldDescription id="code-hint">
                            {editing
                              ? "El código no se puede cambiar."
                              : "Se sugiere el siguiente de la categoría. No se puede cambiar después."}
                          </FieldDescription>
                        )}
                      </FormRow>
                    )}
                  />
                  {textField("partNumber", "No. de parte")}
                  {textField("description", "Descripción")}
                  {editing &&
                    selectField("categoryCode", "Categoría", categoryItems)}
                  {textField("brand", "Marca", brands)}
                  {editing && (
                    <Controller
                      name="status"
                      control={form.control}
                      render={({ field }) => (
                        // The row's "Estado" label is visual; the checkbox's own
                        // label ("Activo") names it.
                        <FormRow label="Estado">
                          <Field
                            orientation="horizontal"
                            // pt-1.5 lines the checkbox label up with the row label (h-7).
                            className="@md/field-group:pt-1.5"
                          >
                            <Checkbox
                              ref={field.ref}
                              id="status"
                              checked={field.value === "active"}
                              onCheckedChange={(checked) =>
                                field.onChange(checked ? "active" : "inactive")
                              }
                              onBlur={field.onBlur}
                              aria-describedby="status-hint"
                            />
                            <FieldContent>
                              <FieldLabel htmlFor="status">Activo</FieldLabel>
                              <FieldDescription id="status-hint">
                                Un producto inactivo no se puede vender, pero
                                sigue en los reportes con su historial.
                              </FieldDescription>
                            </FieldContent>
                          </Field>
                        </FormRow>
                      )}
                    />
                  )}
                </FieldGroup>
              </FieldSet>
              <FieldSeparator className="lg:hidden" />
              <FieldSet>
                <FieldLegend>Precio</FieldLegend>
                <FieldGroup>
                  <Controller
                    name="unitCost"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <FormRow
                        label="Costo unitario"
                        htmlFor="unitCost"
                        invalid={fieldState.invalid}
                      >
                        <InputGroup>
                          <InputGroupAddon>
                            <InputGroupText>Q</InputGroupText>
                          </InputGroupAddon>
                          <InputGroupInput
                            {...field}
                            id="unitCost"
                            readOnly={editing}
                            inputMode="decimal"
                            autoComplete="off"
                            className="text-right tabular-nums read-only:text-muted-foreground"
                            aria-invalid={fieldState.invalid}
                            aria-describedby={
                              fieldState.invalid
                                ? "unitCost-error"
                                : "unitCost-hint"
                            }
                          />
                        </InputGroup>
                        {fieldState.invalid ? (
                          <FieldError
                            id="unitCost-error"
                            errors={[fieldState.error]}
                          />
                        ) : (
                          <FieldDescription id="unitCost-hint">
                            {editing
                              ? "Viene de compras; no se edita aquí."
                              : "Costo inicial. Después lo actualizan las compras."}
                          </FieldDescription>
                        )}
                      </FormRow>
                    )}
                  />
                  {selectField(
                    "pricingMethod",
                    "Método",
                    methodItems,
                    (method) => {
                      // Switching to a custom rule starts from the category's
                      // margin instead of an empty field.
                      if (method !== "category" && !form.getValues("rate")) {
                        form.setValue(
                          "rate",
                          ratioToPercentText(category?.targetMargin ?? 0)
                        )
                      }
                    }
                  )}
                  {pricingMethod === "category" ? (
                    <FormRow label="Porcentaje" htmlFor="rate-category">
                      <InputGroup>
                        <InputGroupInput
                          id="rate-category"
                          value={
                            category
                              ? ratioToPercentText(category.targetMargin)
                              : ""
                          }
                          readOnly
                          className="text-right text-muted-foreground tabular-nums"
                          aria-describedby="rate-category-hint"
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupText>%</InputGroupText>
                        </InputGroupAddon>
                      </InputGroup>
                      <FieldDescription id="rate-category-hint">
                        Margen meta de {category?.name ?? "la categoría"}. Se
                        cambia en Categorías y aplica a todos sus productos.
                      </FieldDescription>
                    </FormRow>
                  ) : (
                    <Controller
                      name="rate"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <FormRow
                          label="Porcentaje"
                          htmlFor="rate"
                          invalid={fieldState.invalid}
                        >
                          <InputGroup>
                            <InputGroupInput
                              {...field}
                              id="rate"
                              inputMode="decimal"
                              autoComplete="off"
                              className="text-right tabular-nums"
                              aria-invalid={fieldState.invalid}
                              aria-describedby={
                                fieldState.invalid ? "rate-error" : "rate-hint"
                              }
                            />
                            <InputGroupAddon align="inline-end">
                              <InputGroupText>%</InputGroupText>
                            </InputGroupAddon>
                          </InputGroup>
                          {fieldState.invalid ? (
                            <FieldError
                              id="rate-error"
                              errors={[fieldState.error]}
                            />
                          ) : (
                            <FieldDescription id="rate-hint">
                              {pricingMethod === "margin"
                                ? "Precio = costo ÷ (1 − margen)."
                                : "Precio = costo × (1 + recargo)."}
                            </FieldDescription>
                          )}
                        </FormRow>
                      )}
                    />
                  )}
                  {selectField("rounding", "Redondeo", roundingItems)}
                  <FormRow label="Precio calculado">
                    <dl
                      aria-live="polite"
                      className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md bg-muted/50 px-3 py-2 text-xs tabular-nums"
                    >
                      <dt className="text-muted-foreground">Sin IVA</dt>
                      <dd className="text-right font-medium">
                        {price === null ? "—" : formatMoney(price)}
                      </dd>
                      <dt className="text-muted-foreground">Con IVA</dt>
                      <dd className="text-right">
                        {price === null ? "—" : formatMoney(withVat(price))}
                      </dd>
                      <dt className="text-muted-foreground">Margen</dt>
                      <dd className="text-right">
                        {margin === null ? (
                          "—"
                        ) : (
                          <>
                            <span
                              className={
                                category && margin >= category.targetMargin
                                  ? "text-success"
                                  : "text-destructive"
                              }
                            >
                              {formatPercent(margin)}
                            </span>
                            {category && (
                              <span className="text-muted-foreground">
                                {" "}
                                (meta {formatPercent(category.targetMargin)})
                              </span>
                            )}
                          </>
                        )}
                      </dd>
                    </dl>
                  </FormRow>
                </FieldGroup>
              </FieldSet>
            </div>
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
                    : "Crear producto"}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
