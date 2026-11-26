// Price calculation from a product's (fixed) cost and its pricing rule.
// Plain module: the product form uses it for the live preview and the data
// layer uses it for the stored price, so both always agree.

/** Guatemala's VAT (IVA). Prices are stored before VAT. */
export const VAT_RATE = 0.12

export const PRICING_METHODS = ["category", "margin", "markup"] as const
export type PricingMethod = (typeof PRICING_METHODS)[number]

export const PRICING_METHOD_LABELS: Record<PricingMethod, string> = {
  category: "Margen de la categoría",
  margin: "Margen sobre precio",
  markup: "Recargo sobre costo",
}

export const ROUNDINGS = ["none", "unit", "nine", "ten"] as const
export type Rounding = (typeof ROUNDINGS)[number]

export const ROUNDING_LABELS: Record<Rounding, string> = {
  none: "Sin redondeo (centavos)",
  unit: "Al quetzal",
  nine: "Terminar en 9",
  ten: "A la decena",
}

/** Highest margin on price a rule may ask for (a margin of 100 % is ∞). */
export const MAX_MARGIN = 0.9
/** Highest markup on cost. */
export const MAX_MARKUP = 5

export type PricingRule = {
  method: PricingMethod
  /** Ratio (0.25 = 25 %). Null when the method is "category". */
  rate: number | null
  rounding: Rounding
}

// Float noise (0.1 + 0.2) must not push a whole number up a step.
const ceil = (value: number) => Math.ceil(Math.round(value * 1e6) / 1e6)

/** Rounds up, so rounding never lowers the margin the rule asked for. */
export function roundPrice(price: number, rounding: Rounding) {
  switch (rounding) {
    case "none":
      return ceil(price * 100) / 100
    case "unit":
      return ceil(price)
    case "nine": {
      const whole = ceil(price)
      return whole + ((9 - (whole % 10)) % 10)
    }
    case "ten":
      return ceil(price / 10) * 10
  }
}

/**
 * Unit price before VAT.
 * - Margin on price: price = cost ÷ (1 − margin). 25 % margin on Q75 → Q100.
 * - Markup on cost: price = cost × (1 + markup). 25 % markup on Q80 → Q100.
 */
export function calculatePrice(
  unitCost: number,
  rule: PricingRule,
  categoryMargin: number
) {
  const raw =
    rule.method === "markup"
      ? unitCost * (1 + (rule.rate ?? 0))
      : unitCost /
        (1 - (rule.method === "category" ? categoryMargin : (rule.rate ?? 0)))
  return roundPrice(raw, rule.rounding)
}

/** (price − cost) ÷ price; 0 when the price is 0. */
export function marginOf(unitCost: number, unitPrice: number) {
  return unitPrice > 0 ? (unitPrice - unitCost) / unitPrice : 0
}

export function withVat(price: number) {
  return Math.round(price * (1 + VAT_RATE) * 100) / 100
}

/** "25" or "12.5" for a form field, from a ratio. */
export function ratioToPercentText(ratio: number) {
  return String(Math.round(ratio * 1000) / 10)
}
