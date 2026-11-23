import { createColumnHelper, type RowData } from "@tanstack/react-table"

import type { DataTableFeatures } from "./features"

/** Column helper typed with the shared DataTable features. */
export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>()
}

/** Sum of a value over the rows that pass the search (for footer totals). */
export function sumFiltered<TData>(
  table: { getFilteredRowModel: () => { rows: { original: TData }[] } },
  value: (row: TData) => number
) {
  return table
    .getFilteredRowModel()
    .rows.reduce((total, row) => total + value(row.original), 0)
}
