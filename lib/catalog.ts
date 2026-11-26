// Catalog values shared by the data layer, the forms and the lists. Plain
// module, so client components can import it too.

/** A product's status, like the `Estatus` column ('Activo' / 'Inactivo'). */
export const PRODUCT_STATUSES = ["active", "inactive"] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  active: "Activo",
  inactive: "Inactivo",
}

/**
 * The product list's `?estado=` filter (Spanish, since people see the URL).
 * No parameter means active products only.
 */
export const STATUS_FILTERS = {
  activos: { label: "Activos", status: "active" },
  inactivos: { label: "Inactivos", status: "inactive" },
  todos: { label: "Todos", status: undefined },
} as const satisfies Record<
  string,
  { label: string; status: ProductStatus | undefined }
>

export type StatusFilter = keyof typeof STATUS_FILTERS

export function parseStatusFilter(value: unknown): StatusFilter {
  return value === "inactivos" || value === "todos" ? value : "activos"
}
