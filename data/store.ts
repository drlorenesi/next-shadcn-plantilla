import "server-only"

import type { PricingRule } from "@/lib/pricing"

import categorySeed from "./seed/categories.json"
import productSeed from "./seed/products.json"

// Dummy database: the seed JSON copied into server memory, so the catalog
// screens can create, edit and delete. Changes last until the server
// restarts. A real project deletes this file; data/products.ts and
// data/categories.ts query its tables instead.

export type CategoryRecord = {
  code: string
  name: string
  /** Margin on price that products priced "by category" use (0.25 = 25 %). */
  targetMargin: number
}

export type ProductRecord = {
  code: string
  partNumber: string
  description: string
  categoryCode: string
  brand: string
  /** Fixed here: in a real system it comes from purchasing or inventory. */
  unitCost: number
  pricing: PricingRule
  /** Expected units a day, for the dummy sales generator (data/reports.ts). */
  dailyUnits: number
}

type Tables = {
  categories: Map<string, CategoryRecord>
  products: Map<string, ProductRecord>
  /** Bumped on every write, so derived views know when to rebuild. */
  version: number
}

// On globalThis so the data survives dev hot reloads (which re-run modules)
// and every module instance sees the same tables.
const store = globalThis as typeof globalThis & { catalogTables?: Tables }

export const db: Tables = (store.catalogTables ??= {
  categories: new Map(categorySeed.map((row) => [row.code, { ...row }])),
  products: new Map(
    productSeed.map((row) => [
      row.code,
      { ...row, pricing: { ...row.pricing } as PricingRule },
    ])
  ),
  version: 0,
})

/** Simulated database latency, so loading states are visible in development. */
export const sleep = (ms = 300) =>
  new Promise((resolve) => setTimeout(resolve, ms))
