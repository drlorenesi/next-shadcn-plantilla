import type { Metadata } from "next"

import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { PageHeader } from "@/components/page-header"
import { navTrail } from "@/lib/nav"

import { CategoryForm } from "../category-form"

export const metadata: Metadata = { title: "Nueva categoría" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader
        breadcrumb={
          <PageBreadcrumb
            items={[
              ...navTrail("/catalogos/categorias"),
              { label: "Nueva categoría" },
            ]}
          />
        }
        title="Nueva categoría"
        description="Después podrás asignarla a productos desde su ficha."
      />
      <CategoryForm />
    </div>
  )
}
