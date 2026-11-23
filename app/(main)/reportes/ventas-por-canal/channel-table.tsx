"use client"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { formatDecimal } from "@/lib/format"
import type { ChannelSalesRow } from "@/lib/reports/types"
import type { DateRange } from "@/lib/validation"

const column = createDataTableColumnHelper<ChannelSalesRow>()

// A money column: right-aligned amount, total of the filtered rows below.
function amount(
  key: "sales" | "discountNotes" | "returnNotes" | "net",
  label: string
) {
  return column.accessor(key, {
    meta: { label, align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
    footer: ({ table }) => formatDecimal(sumFiltered(table, (row) => row[key])),
  })
}

const columns = column.columns([
  column.accessor("channel", {
    meta: { label: "Canal" },
    footer: () => "Total",
  }),
  amount("sales", "Ventas sin IVA"),
  amount("discountNotes", "NC descuento"),
  amount("returnNotes", "NC devolución"),
  amount("net", "Total neto"),
])

export function ChannelTable({
  rows,
  range,
}: {
  rows: ChannelSalesRow[]
  range: DateRange
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      label="Ventas por canal"
      exportName={`ventas-por-canal_${range.inicio}_${range.fin}`}
      initialSorting={[{ id: "channel", desc: false }]}
    />
  )
}
