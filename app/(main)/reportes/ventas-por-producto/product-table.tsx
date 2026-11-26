"use client"

import Link from "next/link"
import { cn } from "cn"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { formatDecimal, formatInteger, formatPercent } from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
import type { ProductSalesRow } from "@/lib/reports/types"
import type { DateRange } from "@/lib/validation"

import { ABC_COLORS } from "./analysis"

const column = createDataTableColumnHelper<ProductSalesRow>()

function amount(key: "totalCost" | "totalSales" | "profit", label: string) {
  return column.accessor(key, {
    meta: { label, align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
    footer: ({ table }) => formatDecimal(sumFiltered(table, (row) => row[key])),
  })
}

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
    footer: () => "Total",
  }),
  column.accessor("partNumber", { meta: { label: "No. de parte" } }),
  column.accessor("description", {
    meta: { label: "Descripción" },
    // Long names wrap instead of widening the table.
    cell: ({ getValue }) => (
      <span className="block min-w-48 whitespace-normal">{getValue()}</span>
    ),
  }),
  column.accessor("category", { meta: { label: "Categoría" } }),
  column.accessor("abc", {
    meta: { label: "ABC" },
    // The Pareto chart's swatch, so the table doubles as its key.
    cell: ({ getValue }) => (
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-sm"
          style={{ background: ABC_COLORS[getValue()] }}
        />
        {getValue()}
      </span>
    ),
  }),
  column.accessor("units", {
    meta: { label: "Unidades", align: "right" },
    cell: ({ getValue }) => formatInteger(getValue()),
    footer: ({ table }) =>
      formatInteger(sumFiltered(table, (row) => row.units)),
  }),
  amount("totalCost", "Costo total"),
  amount("totalSales", "Venta total"),
  amount("profit", "Utilidad"),
  column.accessor("margin", {
    meta: { label: "Margen", align: "right" },
    cell: ({ getValue }) => {
      const margin = getValue()
      return (
        <span
          className={cn(
            margin >= TARGET_MARGIN ? "text-success" : "text-destructive"
          )}
        >
          {formatPercent(margin)}
        </span>
      )
    },
    // Weighted margin of the filtered rows (not an average of percentages).
    footer: ({ table }) => {
      const sales = sumFiltered(table, (row) => row.totalSales)
      const profit = sumFiltered(table, (row) => row.profit)
      return sales ? formatPercent(profit / sales) : "—"
    },
  }),
  column.accessor("averagePrice", {
    meta: { label: "Precio prom. con IVA", align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
  }),
])

export function ProductTable({
  rows,
  range,
}: {
  rows: ProductSalesRow[]
  range: DateRange
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      label="Ventas por producto"
      exportName={`ventas-por-producto_${range.inicio}_${range.fin}`}
      initialSorting={[{ id: "totalSales", desc: true }]}
    />
  )
}
