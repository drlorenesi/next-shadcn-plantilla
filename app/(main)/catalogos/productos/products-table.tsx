"use client"

import Link from "next/link"
import { cn } from "cn"

import { createDataTableColumnHelper } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { Product } from "@/data/products"
import { formatDecimal, formatPercent } from "@/lib/format"
import { PRICING_METHOD_LABELS, marginOf } from "@/lib/pricing"

// Derived values are plain fields, so search, sorting and export use them.
type Row = Product & { margin: number; pricingLabel: string }

const column = createDataTableColumnHelper<Row>()

const columns = column.columns([
  column.accessor("code", {
    meta: { label: "Código" },
    // Only the display is a link: search, sorting and export use the code.
    cell: ({ getValue }) => (
      <Link
        href={`/catalogos/productos/${getValue()}`}
        className="font-medium text-primary underline-offset-4 hover:underline"
      >
        {getValue()}
      </Link>
    ),
  }),
  column.accessor("partNumber", { meta: { label: "No. de parte" } }),
  column.accessor("description", {
    meta: { label: "Descripción" },
    // Long names wrap instead of widening the table.
    cell: ({ getValue }) => (
      <span className="block min-w-48 whitespace-normal">{getValue()}</span>
    ),
  }),
  column.accessor("categoryName", { meta: { label: "Categoría" } }),
  column.accessor("brand", { meta: { label: "Marca" } }),
  column.accessor("unitCost", {
    meta: { label: "Costo", align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
  }),
  column.accessor("unitPrice", {
    meta: { label: "Precio", align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
  }),
  column.accessor("margin", {
    meta: { label: "Margen", align: "right" },
    cell: ({ getValue, row }) => (
      <span
        className={cn(
          getValue() >= row.original.categoryMargin
            ? "text-success"
            : "text-destructive"
        )}
      >
        {formatPercent(getValue())}
      </span>
    ),
  }),
  column.accessor("pricingLabel", { meta: { label: "Regla de precio" } }),
])

export function ProductsTable({ rows }: { rows: Product[] }) {
  const data: Row[] = rows.map((product) => ({
    ...product,
    margin: marginOf(product.unitCost, product.unitPrice),
    pricingLabel: PRICING_METHOD_LABELS[product.pricing.method],
  }))
  return (
    <DataTable
      columns={columns}
      data={data}
      label="Productos"
      exportName="productos"
    />
  )
}
