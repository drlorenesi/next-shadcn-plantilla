// One fixed color per category, shared by the chart and the table, so a
// category looks the same everywhere and never changes color with the range
// (color follows the entity, never its rank). Keyed by the category's code,
// so renaming it in /catalogos/categorias keeps its color.
//
// Same rule as the channel donut: the validated part-to-whole sequence
// (palette slots 1–5 and 7, then plum; no green or red, which read as
// good/bad), in this order. It is also the stack order, bottom to top, so
// touching segments are always neighbors in that validated sequence.
// Every other category, including any added later, folds into a gray
// "Otros", always on top. Never give it a generated hue: keep 7 at most,
// chosen by long-run volume.

export const FEATURED_CATEGORIES = [
  { code: "LAP", color: "var(--chart-1)" }, // Laptops
  { code: "CMP", color: "var(--chart-2)" }, // Componentes
  { code: "ACC", color: "var(--chart-3)" }, // Accesorios
  { code: "MON", color: "var(--chart-4)" }, // Monitores
  { code: "PC", color: "var(--chart-5)" }, // Computadoras
  { code: "PRO", color: "var(--chart-7)" }, // Protección eléctrica
  { code: "IMP", color: "var(--chart-plum)" }, // Impresoras y suministros
] as const

export const OTHER_COLOR = "var(--chart-other)"

const colorOf = new Map<string, string>(
  FEATURED_CATEGORIES.map((category) => [category.code, category.color])
)

export function isFeaturedCategory(code: string) {
  return colorOf.has(code)
}

/** The category's color, or the "Otros" gray when it isn't featured. */
export function categoryColor(code: string) {
  return colorOf.get(code) ?? OTHER_COLOR
}
