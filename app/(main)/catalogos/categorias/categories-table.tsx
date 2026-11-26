"use client"

import Link from "next/link"

import {
  createDataTableColumnHelper,
  sumFiltered,
} from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { Category } from "@/data/categories"
import { formatInteger, formatPercent } from "@/lib/format"

const column = createDataTableColumnHelper<Category>()

const columns = column.columns([
  column.accessor("code", {
    meta: { label: "Código" },
    // Only the display is a link: search, sorting and export use the code.
    cell: ({ getValue }) => (
      <Link
        href={`/catalogos/categorias/${getValue()}`}
        className="font-medium text-primary underline-offset-4 hover:underline"
      >
        {getValue()}
      </Link>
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
