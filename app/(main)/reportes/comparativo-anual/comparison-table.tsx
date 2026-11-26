"use client"

import * as React from "react"

import { DataTable } from "@/components/data-table/data-table"
import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { Change, changeRatio } from "@/components/report-chart/change"
import { periodPartial } from "@/components/report-chart/periods"
import { APP_LOCALE, formatDecimal } from "@/lib/format"
import type { MonthComparison } from "@/lib/reports/types"

type Row = MonthComparison & { name: string }

const monthLong = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "long",
  timeZone: "UTC",
})

const column = createDataTableColumnHelper<Row>()

// Column labels name the years, so they're built per report.
function buildColumns(year: number, priorYear: number) {
  return column.columns([
    column.accessor("name", {
      meta: { label: "Mes" },
      // Calendar order, not alphabetical.
      sortFn: (a: { original: Row }, b: { original: Row }) =>
        a.original.month - b.original.month,
      cell: ({ row, getValue }) => {
        const partial = periodPartial(row.original)
        return (
          <span className="whitespace-nowrap">
            {getValue()}
            {partial && (
              <span className="text-muted-foreground" title={partial}>
                {" "}
                (en curso)
              </span>
            )}
          </span>
        )
      },
      footer: () => "Total",
    }),
    column.accessor("priorSales", {
      meta: { label: String(priorYear), align: "right" },
      cell: ({ getValue }) => formatDecimal(getValue()),
      footer: ({ table }) =>
        formatDecimal(sumFiltered(table, (row) => row.priorSales)),
    }),
    column.accessor("sales", {
      meta: { label: String(year), align: "right" },
      cell: ({ getValue }) => {
        const value = getValue()
        return value === null ? "—" : formatDecimal(value)
      },
      footer: ({ table }) =>
        formatDecimal(sumFiltered(table, (row) => row.sales ?? 0)),
    }),
    column.accessor(
      (row) => changeRatio(row.sales, row.priorSalesToDate) ?? undefined,
      {
        id: "change",
        meta: { label: "Variación", align: "right" },
        cell: ({ getValue }) => <Change ratio={getValue() ?? null} />,
        // Like-for-like: this year's sales vs. the same days last year.
        footer: ({ table }) => (
          <Change
            ratio={changeRatio(
              sumFiltered(table, (row) => row.sales ?? 0),
              sumFiltered(table, (row) =>
                row.sales === null ? 0 : row.priorSalesToDate
              )
            )}
          />
        ),
      }
    ),
  ])
}

export function ComparisonTable({
  rows,
  year,
  priorYear,
}: {
  rows: MonthComparison[]
  year: number
  priorYear: number
}) {
  const columns = React.useMemo(
    () => buildColumns(year, priorYear),
    [year, priorYear]
  )
  const data = React.useMemo(
    () =>
      rows.map((row) => {
        const name = monthLong.format(new Date(`${row.start}T12:00:00Z`))
        return { ...row, name: name.charAt(0).toUpperCase() + name.slice(1) }
      }),
    [rows]
  )
  return (
    <DataTable
      columns={columns}
      data={data}
      label={`Comparativo ${year} vs. ${priorYear}`}
      exportName={`comparativo-anual_${year}_vs_${priorYear}`}
      initialSorting={[{ id: "name", desc: false }]}
    />
  )
}
