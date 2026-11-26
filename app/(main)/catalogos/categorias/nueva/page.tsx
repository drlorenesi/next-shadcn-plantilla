import type { Metadata } from "next"

import { CategoryForm } from "../category-form"

export const metadata: Metadata = { title: "Nueva categoría" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Nueva categoría
        </h1>
        <p className="text-sm text-muted-foreground">
          Después podrás asignarla a productos desde su ficha.
        </p>
      </div>
      <CategoryForm />
    </div>
  )
}
