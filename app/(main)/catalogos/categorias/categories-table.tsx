"use client"

import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import { TableLink } from "@/components/data-table/table-link"
import type { Category } from "@/data/categories"
import { formatInteger, formatPercent } from "@/lib/format"

const column = createDataTableColumnHelper<Category>()

const columns = column.columns([
  column.accessor("code", {
    meta: { label: "Código" },
    // Only the display is a link: search, sorting and export use the code.
    cell: ({ getValue }) => (
      <TableLink href={`/catalogos/categorias/${getValue()}`}>
        {getValue()}
      </TableLink>
    ),
    footer: () => "Total",
  }),
  column.accessor("name", { meta: { label: "Nombre" } }),
  column.accessor("targetMargin", {
    meta: { label: "Margen meta", align: "right" },
    cell: ({ getValue }) => formatPercent(getValue()),
  }),
  column.accessor("productCount", {
    meta: { label: "Productos", align: "right" },
    cell: ({ getValue }) => formatInteger(getValue()),
    footer: ({ table }) =>
      formatInteger(sumFiltered(table, (row) => row.productCount)),
  }),
])

export function CategoriesTable({ rows }: { rows: Category[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      label="Categorías"
      exportName="categorias"
      initialSorting={[{ id: "name", desc: false }]}
    />
  )
}
