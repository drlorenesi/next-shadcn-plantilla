"use client"

import * as React from "react"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

export type ProductOption = { code: string; description: string }

type Item = { value: string; label: string; description: string }

/**
 * Searchable product picker: type part of the code or the description
 * (accent- and case-insensitive). The value is the product code, "" when
 * nothing is picked. Pass active products only (`getProducts("active")`),
 * and have the action refuse an inactive or unknown code as well.
 *
 * Extra props (`id`, `ref`, `aria-*`, `onBlur`, `placeholder`) go to the
 * input, so it wires into a `Controller` like an `Input`.
 */
export function ProductCombobox({
  products,
  value,
  onValueChange,
  placeholder = "Busca por código o descripción",
  ...inputProps
}: {
  products: ProductOption[]
  value: string
  onValueChange: (code: string) => void
} & Omit<
  React.ComponentProps<typeof ComboboxInput>,
  "value" | "defaultValue" | "onChange"
>) {
  const items = React.useMemo<Item[]>(
    () =>
      products.map((product) => ({
        value: product.code,
        // The label is what's filtered and what the input shows once picked.
        label: `${product.code} · ${product.description}`,
        description: product.description,
      })),
    [products]
  )
  const selected = items.find((item) => item.value === value) ?? null

  return (
    <Combobox
      items={items}
      value={selected}
      onValueChange={(item) => onValueChange(item?.value ?? "")}
      autoHighlight
    >
      <ComboboxInput
        placeholder={placeholder}
        showClear={!!selected}
        {...inputProps}
      />
      <ComboboxContent>
        <ComboboxEmpty>Ningún producto coincide.</ComboboxEmpty>
        <ComboboxList>
          {(item: Item) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="shrink-0 font-mono text-muted-foreground">
                {item.value}
              </span>
              <span className="truncate pr-4">{item.description}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
