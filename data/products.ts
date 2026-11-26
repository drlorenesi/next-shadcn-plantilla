import "server-only"

import { connection } from "next/server"
import { cache } from "react"

import { calculatePrice, type PricingRule } from "@/lib/pricing"

import { db, sleep, type ProductRecord } from "./store"

// Product queries. Pages and Server Actions call these functions; they never
// hold SQL themselves. In a real project each body becomes a parameterized
// query through lib/db.ts, for example with mssql:
//
//   export const getProduct = cache(async (code: string) => {
//     const { recordset } = await sql.query<Product>`
//       SELECT P.Codigo AS code, P.[Codigo Alt] AS partNumber, …
//       FROM PRODUCTO AS P
//       WHERE P.Codigo = ${code}`   // bound as a parameter, never pasted in
//     return recordset[0] ?? null
//   })
//
// The template has no database: these read and write the in-memory tables
// in data/store.ts.

/** What screens see of a product: plain values, safe to pass to the client. */
export type Product = Omit<ProductRecord, "dailyUnits"> & {
  categoryName: string
  /** The category's target margin, used when pricing is "category". */
  categoryMargin: number
  /** Before VAT, calculated from the cost and the pricing rule. */
  unitPrice: number
}

/** What the product form may change. The code and the cost are fixed. */
export type ProductUpdate = Pick<
  ProductRecord,
  "partNumber" | "description" | "categoryCode" | "brand" | "pricing"
>

function toProduct({ dailyUnits, ...product }: ProductRecord): Product {
  void dailyUnits
  const category = db.categories.get(product.categoryCode)
  const categoryMargin = category?.targetMargin ?? 0
  return {
    ...product,
    categoryName: category?.name ?? product.categoryCode,
    categoryMargin,
    unitPrice: calculatePrice(
      product.unitCost,
      product.pricing,
      categoryMargin
    ),
  }
}

/** A product as the dummy sales generator needs it (data/reports.ts only). */
export type CatalogProduct = Product & { category: string; dailyUnits: number }

const view = globalThis as typeof globalThis & {
  catalogView?: { version: number; rows: CatalogProduct[] }
}

/** Every product with its category and price, rebuilt only after a write. */
export function catalog(): CatalogProduct[] {
  if (view.catalogView?.version !== db.version) {
    view.catalogView = {
      version: db.version,
      rows: [...db.products.values()].map((record) => {
        const product = toProduct(record)
        return {
          ...product,
          category: product.categoryName,
          dailyUnits: record.dailyUnits,
        }
      }),
    }
  }
  return view.catalogView.rows
}

/** Every product, by code. */
export const getProducts = cache(async (): Promise<Product[]> => {
  // Read at request time, never while prerendering at build (when a real
  // database may not be reachable).
  await connection()
  await sleep()
  return [...db.products.values()]
    .map(toProduct)
    .sort((a, b) => a.code.localeCompare(b.code))
})

/**
 * One product, or null when the code doesn't exist. Wrapped in React's
 * `cache`, so generateMetadata and the page share one query per request.
 */
export const getProduct = cache(
  async (code: string): Promise<Product | null> => {
    await connection()
    await sleep()
    const product = db.products.get(code)
    return product ? toProduct(product) : null
  }
)

/** Existing brands, sorted, to suggest in the product form. */
export const getBrands = cache(async () => {
  await connection()
  return [...new Set([...db.products.values()].map((p) => p.brand))].sort(
    (a, b) => a.localeCompare(b, "es")
  )
})

/** Why a save was refused, so the action can point at the right field. */
export type ProductConflict = "missing" | "category"

export async function updateProduct(
  code: string,
  values: ProductUpdate
): Promise<ProductConflict | null> {
  await sleep()
  const product = db.products.get(code)
  if (!product) return "missing"
  if (!db.categories.has(values.categoryCode)) return "category"
  db.products.set(code, {
    ...product,
    ...values,
    pricing: { ...values.pricing } as PricingRule,
  })
  db.version++
  return null
}
