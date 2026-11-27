import type { Metadata } from "next"

import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { PageHeader } from "@/components/page-header"
import { getCategories } from "@/data/categories"
import { getBrands, getNextProductCodes } from "@/data/products"
import { navTrail } from "@/lib/nav"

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
      <PageHeader
        className="max-w-2xl"
        breadcrumb={
          <PageBreadcrumb
            items={[
              ...navTrail("/catalogos/productos"),
              { label: "Nuevo producto" },
            ]}
          />
        }
        title="Nuevo producto"
        description="Elige la categoría primero: se sugiere el siguiente código de su numeración."
      />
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
