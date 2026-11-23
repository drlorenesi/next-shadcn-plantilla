import { dateRangeSchema, type DateRange } from "@/lib/validation"

type SearchParams = Record<string, string | string[] | undefined>

export type RangeParams =
  /** No range in the URL yet: show the form only. */
  | { status: "empty" }
  /** A hand-edited or stale URL: show what's wrong, inline. */
  | { status: "invalid"; errors: string[] }
  | { status: "valid"; range: DateRange }

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

/**
 * Reads ?inicio=…&fin=… with the same schema the form uses. The URL is user
 * input, so it's validated on the server before any query runs.
 */
export function parseRangeParams(searchParams: SearchParams): RangeParams {
  const inicio = first(searchParams.inicio)
  const fin = first(searchParams.fin)
  if (inicio === undefined && fin === undefined) return { status: "empty" }

  const result = dateRangeSchema.safeParse({
    inicio: inicio ?? "",
    fin: fin ?? "",
  })
  if (result.success) return { status: "valid", range: result.data }

  // One message per field, field order (inicio first).
  const seen = new Set<string>()
  const errors = result.error.issues
    .filter((issue) => {
      const key = String(issue.path[0])
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((issue) => issue.message)
  return { status: "invalid", errors }
}
