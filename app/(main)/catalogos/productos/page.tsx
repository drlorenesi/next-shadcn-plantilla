import type { Metadata } from "next"

import { getProducts } from "@/data/products"

import { ProductsTable } from "./products-table"

export const metadata: Metadata = { title: "Productos" }

export default async function Page() {
  const products = await getProducts()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
        <p className="text-sm text-muted-foreground">
          El catálogo de productos. Elige un código para editar sus datos y su
          regla de precio. Montos en quetzales, sin IVA.
        </p>
      </div>
      <ProductsTable rows={products} />
    </div>
  )
}
