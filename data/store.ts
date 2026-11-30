import "server-only"

import { deflateRawSync, inflateRawSync } from "node:zlib"
import { cookies } from "next/headers"
import { cache } from "react"
import { z } from "zod"

import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/catalog"
import { PRICING_METHODS, ROUNDINGS, type PricingRule } from "@/lib/pricing"

import categorySeed from "./seed/categories.json"
import productSeed from "./seed/products.json"

// Dummy database: the seed JSON plus each visitor's own changes, so the
// catalog screens can create, edit and delete on a public demo without
// visitors seeing (or breaking) each other's data. A real project deletes
// this file; data/products.ts and data/categories.ts query its tables
// instead.
//
// Why a cookie and not server memory: on Vercel (or any host that runs
// several instances and recycles them), memory isn't shared. An edit saved on
// one instance would vanish when the next request lands on another, and
// whatever survives is seen by every visitor. The cookie travels with each
// request, so every instance sees the same data for that visitor, and
// nobody else's.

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
  /** Inactive products can't be sold but stay in the reports (history). */
  status: ProductStatus
  /** Fixed here: in a real system it comes from purchasing or inventory. */
  unitCost: number
  pricing: PricingRule
  /** Expected units a day, for the dummy sales generator (data/reports.ts). */
  dailyUnits: number
}

export type Tables = {
  categories: Map<string, CategoryRecord>
  products: Map<string, ProductRecord>
}

/** Bump when CategoryRecord or ProductRecord change shape: old cookies drop. */
const SCHEMA = 2

const COOKIE = "plantilla-demo"
/** Changes expire a day after the visitor's last save. */
const MAX_AGE = 60 * 60 * 24
/** Browsers cap a cookie at about 4 KB, name and attributes included. */
const MAX_COOKIE_CHARS = 3800

const seedCategories = categorySeed.map((row) => ({ ...row }))
const seedProducts = productSeed.map(
  (row) =>
    ({
      ...row,
      status: row.status as ProductStatus,
      pricing: { ...row.pricing } as PricingRule,
    }) satisfies ProductRecord
)

// The cookie comes from the browser, so it's validated like any input: a
// tampered one is dropped (it would only ever affect that visitor anyway).
const text = z.string().max(200)
const categoryRecord = z.object({
  code: text,
  name: text,
  targetMargin: z.number().min(0).max(1),
})
const productRecord = z.object({
  code: text,
  partNumber: text,
  description: text,
  categoryCode: text,
  brand: text,
  status: z.enum(PRODUCT_STATUSES),
  unitCost: z.number().min(0).max(1e9),
  pricing: z.object({
    method: z.enum(PRICING_METHODS),
    rate: z.number().min(0).max(10).nullable(),
    rounding: z.enum(ROUNDINGS),
  }),
  dailyUnits: z.number().min(0).max(1000),
})
const overlaySchema = z.object({
  schema: z.literal(SCHEMA),
  /** Changed or created records by code; null means deleted. */
  categories: z.record(z.string(), categoryRecord.nullable()),
  products: z.record(z.string(), productRecord.nullable()),
})
type Overlay = z.infer<typeof overlaySchema>

const emptyOverlay = (): Overlay => ({
  schema: SCHEMA,
  categories: {},
  products: {},
})

function encode(overlay: Overlay) {
  return deflateRawSync(JSON.stringify(overlay)).toString("base64url")
}

function decode(value: string | undefined): Overlay {
  if (!value || value.length > MAX_COOKIE_CHARS) return emptyOverlay()
  try {
    const json = inflateRawSync(Buffer.from(value, "base64url"), {
      maxOutputLength: 64 * 1024,
    }).toString()
    const parsed = overlaySchema.safeParse(JSON.parse(json))
    return parsed.success ? (parsed.data as Overlay) : emptyOverlay()
  } catch {
    return emptyOverlay()
  }
}

function apply<T>(
  seed: T[],
  key: (row: T) => string,
  changes: Record<string, T | null>
) {
  const table = new Map(seed.map((row) => [key(row), row]))
  for (const [code, row] of Object.entries(changes)) {
    if (row) table.set(code, row)
    else table.delete(code)
  }
  return table
}

const readOverlay = async () => decode((await cookies()).get(COOKIE)?.value)

/**
 * This visitor's tables: the seed with their changes applied. Wrapped in
 * React's `cache`, so one render parses the cookie once.
 */
export const getTables = cache(async (): Promise<Tables> => {
  const overlay = await readOverlay()
  return {
    categories: apply(seedCategories, (row) => row.code, overlay.categories),
    products: apply(seedProducts, (row) => row.code, overlay.products),
  }
})

/** How many records this visitor has created, changed or deleted. */
export async function countChanges() {
  const overlay = await readOverlay()
  return (
    Object.keys(overlay.categories).length +
    Object.keys(overlay.products).length
  )
}

/** Returned by a write when the visitor's changes no longer fit the cookie. */
export const CHANGE_LIMIT = "limit"

/**
 * Saves records for this visitor (null deletes a category). Only for Server
 * Actions: cookies can't be set while a page renders. Returns CHANGE_LIMIT,
 * and saves nothing, when the changes would outgrow the cookie.
 */
export async function writeRecords(changes: {
  categories?: Record<string, CategoryRecord | null>
  products?: Record<string, ProductRecord>
}): Promise<typeof CHANGE_LIMIT | null> {
  const overlay = await readOverlay()
  Object.assign(overlay.categories, changes.categories)
  Object.assign(overlay.products, changes.products)
  // A record put back exactly as seeded isn't a change: drop it, so undoing
  // an edit by hand frees its space.
  for (const row of seedCategories) {
    const changed = overlay.categories[row.code]
    if (changed && sameRecord(changed, row)) delete overlay.categories[row.code]
  }
  for (const row of seedProducts) {
    const changed = overlay.products[row.code]
    if (changed && sameRecord(changed, row)) delete overlay.products[row.code]
  }

  const value = encode(overlay)
  if (value.length > MAX_COOKIE_CHARS) return CHANGE_LIMIT
  ;(await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  })
  return null
}

/** Back to the seed data for this visitor. Server Actions only. */
export async function resetTables() {
  ;(await cookies()).delete(COOKIE)
}

function sameRecord(a: object, b: object) {
  return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b))
}

function sortKeys(value: unknown): unknown {
  if (!value || typeof value !== "object") return value
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => [key, sortKeys(entry)])
  )
}

/** Simulated database latency, so loading states are visible in development. */
export const sleep = (ms = 300) =>
  new Promise((resolve) => setTimeout(resolve, ms))
