"use client"

import { cn } from "cn"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { formatDecimal, formatInteger, formatPercent } from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
import type { CategorySalesRow } from "@/lib/reports/types"
import type { DateRange } from "@/lib/validation"

import { categoryColor } from "./category-colors"

const column = createDataTableColumnHelper<CategorySalesRow>()

function amount(key: "totalCost" | "totalSales" | "profit", label: string) {
  return column.accessor(key, {
    meta: { label, align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
    footer: ({ table }) => formatDecimal(sumFiltered(table, (row) => row[key])),
  })
}

function integer(key: "productCount" | "units", label: string) {
  return column.accessor(key, {
    meta: { label, align: "right" },
    cell: ({ getValue }) => formatInteger(getValue()),
    footer: ({ table }) => formatInteger(sumFiltered(table, (row) => row[key])),
  })
}

const columns = column.columns([
  column.accessor("category", {
    meta: { label: "Categoría" },
    // The chart's swatch, so the table doubles as its color key (gray for
    // the categories folded into "Otros").
    cell: ({ getValue, row }) => (
      <span className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-sm"
          style={{ background: categoryColor(row.original.code) }}
        />
        {getValue()}
      </span>
    ),
    footer: () => "Total",
  }),
  integer("productCount", "Productos"),
  integer("units", "Unidades"),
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
  column.accessor("share", {
    meta: { label: "Participación", align: "right" },
    cell: ({ getValue }) => formatPercent(getValue()),
    footer: ({ table }) =>
      formatPercent(sumFiltered(table, (row) => row.share)),
  }),
])

export function CategoryTable({
  rows,
  range,
}: {
  rows: CategorySalesRow[]
  range: DateRange
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      label="Ventas por categoría"
      exportName={`ventas-por-categoria_${range.inicio}_${range.fin}`}
      initialSorting={[{ id: "totalSales", desc: true }]}
    />
  )
}
