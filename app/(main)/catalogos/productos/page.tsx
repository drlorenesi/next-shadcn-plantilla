import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { getProductStatusCounts, getProducts } from "@/data/products"
import {
  STATUS_FILTERS,
  parseStatusFilter,
  type StatusFilter,
} from "@/lib/catalog"
import { formatInteger } from "@/lib/format"

import { DemoNotice } from "../_demo/demo-notice"
import { ProductsTable } from "./products-table"

export const metadata: Metadata = { title: "Productos" }

const BASE = "/catalogos/productos"

export default async function Page(props: PageProps<"/catalogos/productos">) {
  const { estado } = await props.searchParams
  const filter = parseStatusFilter(estado)
  const [products, counts] = await Promise.all([
    getProducts(STATUS_FILTERS[filter].status),
    getProductStatusCounts(),
  ])
  const countOf: Record<StatusFilter, number> = {
    activos: counts.active,
    inactivos: counts.inactive,
    todos: counts.active + counts.inactive,
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
          <p className="text-sm text-muted-foreground">
            El catálogo de productos. Elige un código para editar sus datos y su
            regla de precio. Montos en quetzales, sin IVA.
          </p>
        </div>
        <Link href={`${BASE}/nuevo`} className={buttonVariants()}>
          <PlusIcon data-icon="inline-start" />
          Nuevo producto
        </Link>
      </div>
      <DemoNotice />
      {/* Plain links (?estado=…): they work before hydration, and each view
          is a shareable URL. No parameter means active products. */}
      <nav aria-label="Estado" className="flex flex-wrap gap-2">
        {(Object.keys(STATUS_FILTERS) as StatusFilter[]).map((key) => (
          <Link
            key={key}
            href={key === "activos" ? BASE : `${BASE}?estado=${key}`}
            aria-current={key === filter ? "page" : undefined}
            className={buttonVariants({
              variant: key === filter ? "secondary" : "ghost",
            })}
          >
            {STATUS_FILTERS[key].label}
            <span className="text-muted-foreground tabular-nums">
              {formatInteger(countOf[key])}
            </span>
          </Link>
        ))}
      </nav>
      <ProductsTable rows={products} filter={filter} />
    </div>
  )
}
