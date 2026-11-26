import type { Metadata } from "next"

import { getCategories } from "@/data/categories"
import { getBrands, getNextProductCodes } from "@/data/products"

import { ProductForm } from "../product-form"

export const metadata: Metadata = { title: "Nuevo producto" }

export default async function Page() {
  const [categories, brands, nextCodes] = await Promise.all([
    getCategories(),
    getBrands(),
    getNextProductCodes(),
  ])

  return (
    // The card spans the page from lg, where the form has two columns.
    <div className="flex max-w-2xl flex-col gap-6 lg:max-w-none">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Nuevo producto
        </h1>
        <p className="text-sm text-muted-foreground">
          Elige la categoría primero: se sugiere el siguiente código de su
          numeración.
        </p>
      </div>
      <ProductForm
        categories={categories.map(({ code, name, targetMargin }) => ({
          code,
          name,
          targetMargin,
        }))}
        brands={brands}
        nextCodes={nextCodes}
      />
    </div>
  )
}
