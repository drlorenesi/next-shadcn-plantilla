import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { getCategories } from "@/data/categories"

import { DemoNotice } from "../_demo/demo-notice"
import { CategoriesTable } from "./categories-table"

export const metadata: Metadata = { title: "Categorías" }

export default async function Page() {
  const categories = await getCategories()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Categorías</h1>
          <p className="text-sm text-muted-foreground">
            Agrupan los productos en los reportes y fijan el margen meta de los
            que tienen precio por categoría.
          </p>
        </div>
        <Link href="/catalogos/categorias/nueva" className={buttonVariants()}>
          <PlusIcon data-icon="inline-start" />
          Nueva categoría
        </Link>
      </div>
      <DemoNotice />
      <CategoriesTable rows={categories} />
    </div>
  )
}
