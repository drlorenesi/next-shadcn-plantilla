"use client"

import * as React from "react"
import { cn } from "cn"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { periodName, periodPartial } from "@/components/report-chart/periods"
import { formatDecimal, formatPercent } from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
import type { Granularity, TrendPeriod } from "@/lib/reports/types"
import type { DateRange } from "@/lib/validation"

import { Change, changeRatio } from "./chart-parts"

type TrendRow = TrendPeriod & { period: string }

const column = createDataTableColumnHelper<TrendRow>()

const amount = (value: number | null) =>
  value === null ? "—" : formatDecimal(value)

const columns = column.columns([
  column.accessor("period", {
    meta: { label: "Periodo" },
    // Sort by date, not by the label's text.
    sortFn: (a: { original: TrendRow }, b: { original: TrendRow }) =>
      a.original.key.localeCompare(b.original.key),
    cell: ({ row, getValue }) => {
      const partial = periodPartial(row.original)
      return (
        <span className="whitespace-nowrap">
          {getValue()}
          {partial && (
            <span className="text-muted-foreground" title={partial}>
              {" "}
              (parcial)
            </span>
          )}
        </span>
      )
    },
    footer: () => "Total",
  }),
  column.accessor("sales", {
    meta: { label: "Venta", align: "right" },
    cell: ({ getValue }) => amount(getValue()),
    footer: ({ table }) =>
      formatDecimal(sumFiltered(table, (row) => row.sales ?? 0)),
  }),
  column.accessor("priorSalesToDate", {
    meta: { label: "Año anterior", align: "right" },
    // A period that hasn't started has nothing to compare yet.
    cell: ({ row, getValue }) =>
      row.original.days ? formatDecimal(getValue()) : "—",
    footer: ({ table }) =>
      formatDecimal(sumFiltered(table, (row) => row.priorSalesToDate)),
  }),
  column.accessor(
    (row) => changeRatio(row.sales, row.priorSalesToDate) ?? undefined,
    {
      id: "change",
      meta: { label: "Variación", align: "right" },
      cell: ({ getValue }) => <Change ratio={getValue() ?? null} />,
      footer: ({ table }) => (
        <Change
          ratio={changeRatio(
            sumFiltered(table, (row) => row.sales ?? 0),
            sumFiltered(table, (row) => row.priorSalesToDate)
          )}
        />
      ),
    }
  ),
  column.accessor("cumulativeSales", {
    meta: { label: "Venta acumulada", align: "right" },
    cell: ({ getValue }) => amount(getValue()),
  }),
  column.accessor("cumulativeGoal", {
    meta: { label: "Meta acumulada", align: "right" },
    cell: ({ getValue }) => formatDecimal(getValue()),
  }),
  column.accessor("margin", {
    meta: { label: "Margen", align: "right" },
    cell: ({ getValue }) => {
      const margin = getValue()
      if (margin === null) return "—"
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
      const sales = sumFiltered(table, (row) => row.sales ?? 0)
      const profit = sumFiltered(table, (row) => row.profit ?? 0)
      return sales ? formatPercent(profit / sales) : "—"
    },
  }),
])

export function TrendTable({
  rows,
  granularity,
  range,
}: {
  rows: TrendPeriod[]
  granularity: Granularity
  range: DateRange
}) {
  const data = React.useMemo(
    () => rows.map((row) => ({ ...row, period: periodName(row, granularity) })),
    [rows, granularity]
  )
  return (
    <DataTable
      columns={columns}
      data={data}
      label="Tendencia de ventas"
      exportName={`tendencia-de-ventas_${range.inicio}_${range.fin}`}
      initialSorting={[{ id: "period", desc: false }]}
    />
  )
}
