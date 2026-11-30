import "server-only"

import { connection } from "next/server"
import { cache } from "react"

import type { ProductStatus } from "@/lib/catalog"
import { calculatePrice, type PricingRule } from "@/lib/pricing"

import {
  CHANGE_LIMIT,
  getTables,
  sleep,
  writeRecords,
  type ProductRecord,
  type Tables,
} from "./store"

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
// The template has no database: these read and write each visitor's tables
// in data/store.ts (the seed plus that visitor's changes).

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
  "partNumber" | "description" | "categoryCode" | "brand" | "status" | "pricing"
>

/** A new product: its details plus the code and the starting cost. */
export type ProductInput = ProductUpdate &
  Pick<ProductRecord, "code" | "unitCost">

function toProduct(
  db: Tables,
  { dailyUnits, ...product }: ProductRecord
): Product {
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

/**
 * Every product with its category and price, for this visitor (their edits
 * show up in the reports). Once per request, thanks to React's `cache`.
 */
export const catalog = cache(async (): Promise<CatalogProduct[]> => {
  const db = await getTables()
  return [...db.products.values()].map((record) => {
    const product = toProduct(db, record)
    return {
      ...product,
      category: product.categoryName,
      dailyUnits: record.dailyUnits,
    }
  })
})

/**
 * Products by code, optionally only one status (in SQL, a parameter:
 * `WHERE (@status IS NULL OR P.Estatus = @status)`).
 */
export const getProducts = cache(
  async (status?: ProductStatus): Promise<Product[]> => {
    // Read at request time, never while prerendering at build (when a real
    // database may not be reachable).
    await connection()
    await sleep()
    const db = await getTables()
    return [...db.products.values()]
      .filter((product) => !status || product.status === status)
      .map((product) => toProduct(db, product))
      .sort((a, b) => a.code.localeCompare(b.code))
  }
)

/** How many products have each status, for the list's filter. */
export const getProductStatusCounts = cache(async () => {
  await connection()
  const db = await getTables()
  const counts: Record<ProductStatus, number> = { active: 0, inactive: 0 }
  for (const product of db.products.values()) counts[product.status]++
  return counts
})

/**
 * One product, or null when the code doesn't exist. Wrapped in React's
 * `cache`, so generateMetadata and the page share one query per request.
 */
export const getProduct = cache(
  async (code: string): Promise<Product | null> => {
    await connection()
    await sleep()
    const db = await getTables()
    const product = db.products.get(code)
    return product ? toProduct(db, product) : null
  }
)

/** Existing brands (of any product, active or not), to suggest in the form. */
export const getBrands = cache(async () => {
  await connection()
  const db = await getTables()
  return [...new Set([...db.products.values()].map((p) => p.brand))].sort(
    (a, b) => a.localeCompare(b, "es")
  )
})

/**
 * The next free code in each category's numbering, to suggest in the new
 * product form: LAP-1004 → LAP-1005. A category without numbered products
 * starts at CODE-0001. In a real database this is a sequence or MAX()+1 (and
 * the insert still has to handle a code taken in the meantime).
 */
export const getNextProductCodes = cache(
  async (): Promise<Record<string, string>> => {
    await connection()
    const db = await getTables()
    const next: Record<string, string> = {}
    for (const category of db.categories.values()) {
      let prefix = category.code
      let digits = 4
      let highest = 0
      for (const product of db.products.values()) {
        if (product.categoryCode !== category.code) continue
        const match = /^([A-Z0-9]+)-(\d+)$/.exec(product.code)
        if (!match) continue
        const number = Number(match[2])
        if (number > highest) {
          highest = number
          prefix = match[1]
          digits = match[2].length
        }
      }
      let number = highest + 1
      const codeFor = (n: number) =>
        `${prefix}-${String(n).padStart(digits, "0")}`
      while (db.products.has(codeFor(number))) number++
      next[category.code] = codeFor(number)
    }
    return next
  }
)

/**
 * Why a save was refused, so the action can point at the right field.
 * "limit": the demo can't hold more of this visitor's changes (data/store.ts).
 */
export type ProductConflict =
  "missing" | "category" | "code" | typeof CHANGE_LIMIT

export async function createProduct(
  values: ProductInput
): Promise<ProductConflict | null> {
  await sleep()
  const db = await getTables()
  if (db.products.has(values.code)) return "code"
  if (!db.categories.has(values.categoryCode)) return "category"
  return writeRecords({
    products: {
      [values.code]: {
        ...values,
        pricing: { ...values.pricing } as PricingRule,
        // The dummy sales generator: a new product has no sales history.
        dailyUnits: 0,
      },
    },
  })
}

export async function updateProduct(
  code: string,
  values: ProductUpdate
): Promise<ProductConflict | null> {
  await sleep()
  const db = await getTables()
  const product = db.products.get(code)
  if (!product) return "missing"
  if (!db.categories.has(values.categoryCode)) return "category"
  return writeRecords({
    products: {
      [code]: {
        ...product,
        ...values,
        pricing: { ...values.pricing } as PricingRule,
      },
    },
  })
}
