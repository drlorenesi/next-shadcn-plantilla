import "server-only"

import { connection } from "next/server"
import { cache } from "react"

import { db, sleep, type CategoryRecord } from "./store"

// Category queries. Same shape as data/products.ts: in a real project each
// body is one parameterized SQL statement, e.g.
//
//   SELECT C.Codigo AS code, C.Nombre AS name, C.MargenMeta AS targetMargin,
//          (SELECT COUNT(*) FROM PRODUCTO P WHERE P.Categoria = C.Codigo)
//            AS productCount
//   FROM CATEGORIA C ORDER BY C.Nombre

export type Category = CategoryRecord & {
  /** Products assigned to it. A category in use can't be deleted. */
  productCount: number
}

export type CategoryInput = Omit<CategoryRecord, "code">

function withCount(category: CategoryRecord): Category {
  let productCount = 0
  for (const product of db.products.values()) {
    if (product.categoryCode === category.code) productCount++
  }
  return { ...category, productCount }
}

/** Every category, by name. */
export const getCategories = cache(async (): Promise<Category[]> => {
  // Read at request time, never while prerendering at build (when a real
  // database may not be reachable).
  await connection()
  await sleep()
  return [...db.categories.values()]
    .map(withCount)
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
})

export const getCategory = cache(
  async (code: string): Promise<Category | null> => {
    await connection()
    await sleep()
    const category = db.categories.get(code)
    return category ? withCount(category) : null
  }
)

/** Why a write was refused, so the action can point at the right field. */
export type CategoryConflict = "code" | "name" | "missing" | "in-use"

function nameTaken(name: string, exceptCode?: string) {
  const key = name.toLocaleLowerCase("es")
  return [...db.categories.values()].some(
    (category) =>
      category.code !== exceptCode &&
      category.name.toLocaleLowerCase("es") === key
  )
}

export async function createCategory(
  category: CategoryRecord
): Promise<CategoryConflict | null> {
  await sleep()
  if (db.categories.has(category.code)) return "code"
  if (nameTaken(category.name)) return "name"
  db.categories.set(category.code, { ...category })
  db.version++
  return null
}

export async function updateCategory(
  code: string,
  values: CategoryInput
): Promise<CategoryConflict | null> {
  await sleep()
  if (!db.categories.has(code)) return "missing"
  if (nameTaken(values.name, code)) return "name"
  db.categories.set(code, { code, ...values })
  db.version++
  return null
}

/** Refused while products still use the category (no orphans). */
export async function deleteCategory(
  code: string
): Promise<CategoryConflict | null> {
  await sleep()
  const category = db.categories.get(code)
  if (!category) return "missing"
  if (withCount(category).productCount > 0) return "in-use"
  db.categories.delete(code)
  db.version++
  return null
}
