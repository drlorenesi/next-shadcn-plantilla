import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { PageHeader } from "@/components/page-header"
import { getCategory } from "@/data/categories"
import { navTrail } from "@/lib/nav"

import { CategoryForm } from "../category-form"
import { DeleteCategoryButton } from "../delete-category-button"

// Read without a <Suspense> around it, so an unknown code calls notFound()
// before streaming starts and the response is a real 404.

export async function generateMetadata(
  props: PageProps<"/catalogos/categorias/[codigo]">
): Promise<Metadata> {
  const { codigo } = await props.params
  const category = await getCategory(codigo)
  return {
    title: category ? `Categoría ${category.name}` : "Categoría no encontrada",
  }
}

export default async function Page(
  props: PageProps<"/catalogos/categorias/[codigo]">
) {
  const { codigo } = await props.params
  const category = await getCategory(codigo)
  if (!category) notFound()

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader
        breadcrumb={
          <PageBreadcrumb
            items={[
              ...navTrail("/catalogos/categorias"),
              { label: category.code },
            ]}
          />
        }
        title={category.name}
        description={`${
          category.productCount === 1
            ? "1 producto"
            : `${category.productCount} productos`
        } en esta categoría.`}
      />
      <CategoryForm category={category} />
      <DeleteCategoryButton category={category} />
    </div>
  )
}
