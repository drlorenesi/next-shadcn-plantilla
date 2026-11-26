import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { getCategories } from "@/data/categories"
import { getBrands, getProduct } from "@/data/products"

import { ProductForm } from "../product-form"

// The product is read without a <Suspense> around it, so an unknown code
// calls notFound() before streaming starts and the response is a real 404.

export async function generateMetadata(
  props: PageProps<"/catalogos/productos/[codigo]">
): Promise<Metadata> {
  const { codigo } = await props.params
  const product = await getProduct(codigo)
  return { title: product ? `Producto ${product.code}` : "Producto" }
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
      <div className="flex max-w-2xl flex-col gap-2">
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs text-muted-foreground">
            {product.code}
          </p>
          {product.status === "inactive" && (
            <Badge variant="outline" className="text-muted-foreground">
              Inactivo
            </Badge>
          )}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {product.description}
        </h1>
        <p className="text-sm text-muted-foreground">
          Edita los datos y la regla de precio. Los cambios se reflejan en los
          reportes.
        </p>
      </div>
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
