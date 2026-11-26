"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { Controller, useWatch } from "react-hook-form"

import { BackButton } from "@/components/back-button"
import { FormRow } from "@/components/form-row"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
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

import { updateProductAction } from "./actions"
import { productSchema, type ProductValues } from "./schema"

type CategoryOption = { code: string; name: string; targetMargin: number }
type TextField = "partNumber" | "description" | "brand"
type SelectFieldName = "categoryCode" | "pricingMethod" | "rounding"

function toValues(product: Product): ProductValues {
  return {
    partNumber: product.partNumber,
    description: product.description,
    categoryCode: product.categoryCode,
    brand: product.brand,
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

export function ProductForm({
  product,
  categories,
  brands,
}: {
  product: Product
  categories: CategoryOption[]
  brands: string[]
}) {
  const { form, action, handleSubmitWithAction } = useHookFormAction(
    updateProductAction.bind(null, product.code),
    zodResolver(productSchema),
    {
      formProps: { defaultValues: toValues(product) },
      actionProps: {
        onSuccess: ({ input }) => {
          toast.add({
            type: "success",
            title: "Producto actualizado",
            description: `Se guardaron los cambios de ${product.code}.`,
          })
          // The saved values become the new baseline (clears isDirty).
          form.reset(input)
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

  const [categoryCode, pricingMethod, rate, rounding] = useWatch({
    control: form.control,
    name: ["categoryCode", "pricingMethod", "rate", "rounding"],
  })
  const category = categories.find((item) => item.code === categoryCode)
  const categoryItems = categories.map((item) => ({
    value: item.code,
    label: item.name,
  }))

  // Live preview with the same function the server uses for the stored price.
  // Hidden while the percentage can't be calculated yet.
  const rateValid =
    pricingMethod === "category" ||
    (/^\d{1,3}(\.\d)?$/.test(rate) &&
      (pricingMethod === "markup" || Number(rate) < 90))
  const price =
    category && rateValid
      ? calculatePrice(
          product.unitCost,
          {
            method: pricingMethod,
            rate: pricingMethod === "category" ? null : Number(rate) / 100,
            rounding,
          },
          category.targetMargin
        )
      : null
  const margin = price === null ? null : marginOf(product.unitCost, price)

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
    onChange?: (value: string) => void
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
              value={field.value}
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
                aria-describedby={fieldState.invalid ? errorId : undefined}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid && (
              <FieldError id={errorId} errors={[fieldState.error]} />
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
            <FieldSet>
              <FieldLegend>Datos generales</FieldLegend>
              <FieldGroup>
                <FormRow label="Código" htmlFor="code">
                  {/* The code is the product's key: shown, not editable. */}
                  <Input
                    id="code"
                    value={product.code}
                    readOnly
                    className="font-mono text-muted-foreground"
                  />
                </FormRow>
                {textField("partNumber", "No. de parte")}
                {textField("description", "Descripción")}
                {selectField("categoryCode", "Categoría", categoryItems)}
                {textField("brand", "Marca", brands)}
              </FieldGroup>
            </FieldSet>
            <FieldSeparator />
            <FieldSet>
              <FieldLegend>Precio</FieldLegend>
              <FieldGroup>
                <FormRow label="Costo unitario" htmlFor="unitCost">
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>Q</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="unitCost"
                      value={product.unitCost.toFixed(2)}
                      readOnly
                      className="text-right text-muted-foreground tabular-nums"
                      aria-describedby="unitCost-hint"
                    />
                  </InputGroup>
                  <FieldDescription id="unitCost-hint">
                    Viene de compras; no se edita aquí.
                  </FieldDescription>
                </FormRow>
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
            {/* Form-level errors from the action's root `_errors`. */}
            {form.formState.errors.root && (
              <FieldError errors={[form.formState.errors.root]} />
            )}
            <Field orientation="horizontal" className="justify-end">
              <BackButton fallback="/catalogos/productos" />
              <Button type="submit" disabled={action.isPending}>
                {action.isPending && (
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                )}
                {action.isPending ? "Guardando…" : "Guardar"}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
