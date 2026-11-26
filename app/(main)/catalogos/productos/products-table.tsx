"use client"

import { cn } from "cn"

import { createDataTableColumnHelper } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import { TableLink } from "@/components/data-table/table-link"
import { Badge } from "@/components/ui/badge"
import type { Product } from "@/data/products"
import { PRODUCT_STATUS_LABELS, type StatusFilter } from "@/lib/catalog"
import { formatDecimal, formatPercent } from "@/lib/format"
import { PRICING_METHOD_LABELS, marginOf } from "@/lib/pricing"

// Derived values are plain fields, so search, sorting and export use them.
type Row = Product & {
  margin: number
  pricingLabel: string
  statusLabel: string
}

const column = createDataTableColumnHelper<Row>()

const columns = column.columns([
  column.accessor("code", {
    meta: { label: "Código" },
    // Only the display is a link: search, sorting and export use the code.
    cell: ({ getValue }) => (
      <TableLink href={`/catalogos/productos/${getValue()}`}>
        {getValue()}
      </TableLink>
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
  column.accessor("statusLabel", {
    meta: { label: "Estado" },
    cell: ({ getValue, row }) => (
      <Badge
        variant={row.original.status === "active" ? "secondary" : "outline"}
        className={
          row.original.status === "active" ? "" : "text-muted-foreground"
        }
      >
        {getValue()}
      </Badge>
    ),
  }),
])

export function ProductsTable({
  rows,
  filter,
}: {
  rows: Product[]
  filter: StatusFilter
}) {
  const data: Row[] = rows.map((product) => ({
    ...product,
    margin: marginOf(product.unitCost, product.unitPrice),
    pricingLabel: PRICING_METHOD_LABELS[product.pricing.method],
    statusLabel: PRODUCT_STATUS_LABELS[product.status],
  }))
  return (
    <DataTable
      columns={columns}
      data={data}
      label="Productos"
      exportName={`productos_${filter}`}
    />
  )
}
