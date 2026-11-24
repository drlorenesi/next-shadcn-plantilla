"use client"

import * as React from "react"
import {
  useTable,
  type ColumnDef,
  type Header,
  type RowData,
  type SortingState,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardCopyIcon,
  DownloadIcon,
  SearchIcon,
} from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { downloadFile, toCsv, toTsv } from "@/lib/csv"
import { formatInteger } from "@/lib/format"

import { features, type DataTableFeatures } from "./features"

const PAGE_SIZES = [
  { label: "15 filas", value: "15" },
  { label: "25 filas", value: "25" },
  { label: "50 filas", value: "50" },
  { label: "Todas", value: "all" },
]

type DataTableProps<TData extends RowData> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<DataTableFeatures, TData, any>[]
  data: TData[]
  /** Accessible name for the table (e.g. "Ventas por canal"). */
  label: string
  /** Base name for the CSV file, without extension. */
  exportName: string
  initialSorting?: SortingState
}

/**
 * Sortable, searchable, paginated table with a totals footer and CSV / copy
 * export. Columns come from createDataTableColumnHelper(); each sets
 * `meta.label` (header text) and, for numbers, `meta.align: "right"`. A
 * column's `footer` renders in the totals row (see sumFiltered).
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  label,
  exportName,
  initialSorting = [],
}: DataTableProps<TData>) {
  const table = useTable({
    features,
    columns,
    data,
    globalFilterFn: "includesText",
    initialState: {
      sorting: initialSorting,
      globalFilter: "",
      pagination: { pageIndex: 0, pageSize: 15 },
    },
  })

  const { globalFilter, pagination } = table.state
  const filteredCount = table.getFilteredRowModel().rows.length
  const rows = table.getRowModel().rows
  const hasFooter = columns.some((column) => column.footer)
  // pageSize is Infinity for "Todas" (0 × Infinity is NaN, hence the check).
  const pageStart = Number.isFinite(pagination.pageSize)
    ? pagination.pageIndex * pagination.pageSize
    : 0
  const firstRow = filteredCount === 0 ? 0 : pageStart + 1
  const lastRow = Math.min(firstRow + rows.length - 1, filteredCount)

  // What gets exported: every row that passes the search, in the current
  // order (not just this page), with raw numbers.
  function exportData() {
    const exportColumns = table.getAllLeafColumns()
    const headers = exportColumns.map(
      (column) => column.columnDef.meta?.label ?? column.id
    )
    const values = table
      .getSortedRowModel()
      .rows.map((row) =>
        exportColumns.map(
          (column) => row.getValue(column.id) as string | number | null
        )
      )
    return { headers, values }
  }

  function downloadCsv() {
    const { headers, values } = exportData()
    downloadFile(
      `${exportName}.csv`,
      toCsv(headers, values),
      "text/csv;charset=utf-8"
    )
  }

  async function copyToClipboard() {
    const { headers, values } = exportData()
    try {
      await navigator.clipboard.writeText(toTsv(headers, values))
      toast.add({
        type: "success",
        title: "Tabla copiada",
        description: `${formatInteger(values.length)} filas listas para pegar en tu hoja de cálculo.`,
      })
    } catch {
      toast.add({
        type: "error",
        title: "No se pudo copiar",
        description: "Tu navegador no permitió acceder al portapapeles.",
      })
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="sm:max-w-64">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={globalFilter ?? ""}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            placeholder="Buscar…"
            aria-label={`Buscar en ${label.toLowerCase()}`}
          />
        </InputGroup>
        <div className="flex items-center gap-2">
          <Select
            items={PAGE_SIZES}
            value={
              Number.isFinite(pagination.pageSize)
                ? String(pagination.pageSize)
                : "all"
            }
            onValueChange={(value) =>
              table.setPageSize(value === "all" ? Infinity : Number(value))
            }
          >
            <SelectTrigger aria-label="Filas por página">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size.value} value={size.value}>
                    {size.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={filteredCount === 0}
              render={<Button variant="outline" />}
            >
              <DownloadIcon data-icon="inline-start" />
              Exportar
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={downloadCsv}>
                  <DownloadIcon />
                  Descargar CSV (Excel)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={copyToClipboard}>
                  <ClipboardCopyIcon />
                  Copiar
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
        <Table aria-label={label}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <SortableHead key={header.id} header={header} />
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={alignClass(cell.column.columnDef.meta?.align)}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center whitespace-normal text-muted-foreground"
                >
                  {globalFilter
                    ? `Ningún resultado para «${globalFilter}».`
                    : "No hay datos para este periodo."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {hasFooter && filteredCount > 0 && (
            <TableFooter>
              {table.getFooterGroups().map((footerGroup) => (
                <TableRow key={footerGroup.id}>
                  {footerGroup.headers.map((header) => (
                    <TableCell
                      key={header.id}
                      className={alignClass(
                        header.column.columnDef.meta?.align
                      )}
                    >
                      <table.FlexRender footer={header} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableFooter>
          )}
        </Table>
      </div>

      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <p aria-live="polite">
          {filteredCount === 0
            ? "0 registros"
            : `Mostrando ${formatInteger(firstRow)}–${formatInteger(lastRow)} de ${formatInteger(filteredCount)}`}
          {globalFilter && filteredCount !== data.length
            ? ` (filtrados de ${formatInteger(data.length)})`
            : null}
        </p>
        {table.getPageCount() > 1 && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">
              Página {pagination.pageIndex + 1} de {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Página anterior"
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Página siguiente"
            >
              <ChevronRightIcon />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function alignClass(align?: "left" | "right") {
  return align === "right" ? "text-right tabular-nums" : undefined
}

function SortableHead<TData extends RowData>({
  header,
}: {
  header: Header<DataTableFeatures, TData, unknown>
}) {
  const { column } = header
  const meta = column.columnDef.meta
  const text = meta?.label ?? column.id
  const sorted = column.getIsSorted()
  const right = meta?.align === "right"

  if (header.isPlaceholder) return <TableHead />
  if (!column.getCanSort()) {
    return <TableHead className={cn(right && "text-right")}>{text}</TableHead>
  }

  const Icon =
    sorted === "asc"
      ? ArrowUpIcon
      : sorted === "desc"
        ? ArrowDownIcon
        : ArrowUpDownIcon

  return (
    <TableHead
      className={cn(right && "text-right")}
      aria-sort={
        sorted === "asc"
          ? "ascending"
          : sorted === "desc"
            ? "descending"
            : undefined
      }
    >
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          // Ghost's hover is bg-muted, invisible on the bg-muted header band.
          "font-semibold hover:bg-foreground/5 dark:hover:bg-foreground/10",
          right ? "-mr-2 flex-row-reverse" : "-ml-2"
        )}
        onClick={column.getToggleSortingHandler()}
      >
        {text}
        <Icon
          data-icon={right ? "inline-start" : "inline-end"}
          className={cn(!sorted && "text-muted-foreground")}
        />
      </Button>
    </TableHead>
  )
}
