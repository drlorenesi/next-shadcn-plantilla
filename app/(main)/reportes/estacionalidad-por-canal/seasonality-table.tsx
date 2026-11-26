"use client"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { formatInteger } from "@/lib/format"
import type { ChannelSeasonalityRow } from "@/lib/reports/types"

import { MONTHS, MONTHS_SHORT, formatIndex, peakMonth } from "./months"

const column = createDataTableColumnHelper<ChannelSeasonalityRow>()

const columns = column.columns([
  column.accessor("channel", {
    meta: { label: "Canal" },
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap">{getValue()}</span>
    ),
    footer: () => "Total",
  }),
  ...MONTHS_SHORT.map((name, i) =>
    column.accessor((row) => row.sales[i] ?? undefined, {
      id: `m${i + 1}`,
      meta: {
        label: name.charAt(0).toUpperCase() + name.slice(1),
        align: "right" as const,
      },
      cell: ({ getValue }) => {
        const value = getValue()
        return value === undefined ? "—" : formatInteger(value)
      },
      footer: ({ table }) =>
        formatInteger(sumFiltered(table, (row) => row.sales[i] ?? 0)),
    })
  ),
  column.accessor("total", {
    meta: { label: "Total", align: "right" },
    cell: ({ getValue }) => formatInteger(getValue()),
    footer: ({ table }) =>
      formatInteger(sumFiltered(table, (row) => row.total)),
  }),
  column.accessor((row) => peakMonth(row) ?? undefined, {
    id: "peak",
    meta: { label: "Mes pico" },
    cell: ({ row, getValue }) => {
      const peak = getValue()
      if (peak === undefined) return "—"
      return (
        <span className="whitespace-nowrap">
          {MONTHS[peak]}{" "}
          <span className="text-muted-foreground">
            ({formatIndex(row.original.index[peak] ?? 1)})
          </span>
        </span>
      )
    },
  }),
])

export function SeasonalityTable({
  rows,
  year,
}: {
  rows: ChannelSeasonalityRow[]
  year: number
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      label={`Estacionalidad por canal ${year}`}
      exportName={`estacionalidad-por-canal_${year}`}
      initialSorting={[{ id: "total", desc: true }]}
    />
  )
}
