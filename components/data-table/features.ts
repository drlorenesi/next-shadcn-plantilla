import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  type FilterFn,
} from "@tanstack/react-table"

// TanStack Table v9: each table declares the features it uses up front (the
// shadcn data-table guide's `data-table-features.ts`). Shared by every
// DataTable so column definitions can be typed against it.

/** Per-column settings read by DataTable. */
export type DataTableColumnMeta = {
  /** Plain-text column name for the sort button's label and exports. */
  label: string
  /** Numbers align right (and use tabular figures). */
  align?: "left" | "right"
}

// Case- and accent-insensitive "contains": "exportacion" finds "Exportación".
const normalize = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const includesText: FilterFn<any, any> = (row, columnId, filterValue) =>
  normalize(row.getValue(columnId)).includes(normalize(filterValue).trim())

export const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesText },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
  columnMeta: {} as DataTableColumnMeta,
})

export type DataTableFeatures = typeof features
