// One fixed color per category, shared by the chart and the table, so a
// category looks the same everywhere and never changes color with the range
// (color follows the entity, never its rank).
//
// Same rule as the channel donut: the validated part-to-whole sequence
// (palette slots 1–5 and 7, then plum; no green or red, which read as
// good/bad), in this order. It is also the stack order, bottom to top, so
// touching segments are always neighbors in that validated sequence.
// Every other category, including any added later, folds into a gray
// "Otros", always on top. Never give it a generated hue: keep 7 at most,
// chosen by long-run volume.

export const FEATURED_CATEGORIES = [
  { name: "Laptops", color: "var(--chart-1)" },
  { name: "Componentes", color: "var(--chart-2)" },
  { name: "Accesorios", color: "var(--chart-3)" },
  { name: "Monitores", color: "var(--chart-4)" },
  { name: "Computadoras", color: "var(--chart-5)" },
  { name: "Protección eléctrica", color: "var(--chart-7)" },
  { name: "Impresoras y suministros", color: "var(--chart-plum)" },
] as const

export const OTHER_COLOR = "var(--chart-other)"

const colorOf = new Map<string, string>(
  FEATURED_CATEGORIES.map((category) => [category.name, category.color])
)

export function isFeaturedCategory(name: string) {
  return colorOf.has(name)
}

/** The category's color, or the "Otros" gray when it isn't featured. */
export function categoryColor(name: string) {
  return colorOf.get(name) ?? OTHER_COLOR
}
