import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { getCategories } from "@/data/categories"
import { getBrands, getProduct } from "@/data/products"
import { navTrail } from "@/lib/nav"

import { ProductForm } from "../product-form"

// The product is read without a <Suspense> around it, so an unknown code
// calls notFound() before streaming starts and the response is a real 404.

export async function generateMetadata(
  props: PageProps<"/catalogos/productos/[codigo]">
): Promise<Metadata> {
  const { codigo } = await props.params
  const product = await getProduct(codigo)
  return {
    title: product ? `Producto ${product.code}` : "Producto no encontrado",
  }
}

export default async function Page(
  props: PageProps<"/catalogos/productos/[codigo]">
) {
  const { codigo } = await props.params
  // getProduct is wrapped in React's cache: this reuses generateMetadata's
  // query instead of running it again.
  const [product, categories, brands] = await Promise.all([
    getProduct(codigo),
    getCategories(),
    getBrands(),
  ])
  if (!product) notFound()

  return (
    // The card spans the page from lg, where the form has two columns.
    <div className="flex max-w-2xl flex-col gap-6 lg:max-w-none">
      <PageHeader
        className="max-w-2xl"
        breadcrumb={
          <PageBreadcrumb
            items={[
              ...navTrail("/catalogos/productos"),
              { label: product.code },
            ]}
          />
        }
        // The code is already the breadcrumb's last item.
        eyebrow={
          product.status === "inactive" && (
            <Badge variant="outline" className="text-muted-foreground">
              Inactivo
            </Badge>
          )
        }
        title={product.description}
        description="Edita los datos y la regla de precio. Los cambios se reflejan en los reportes."
      />
      <ProductForm
        product={product}
        categories={categories.map(({ code, name, targetMargin }) => ({
          code,
          name,
          targetMargin,
        }))}
        brands={brands}
      />
    </div>
  )
}
