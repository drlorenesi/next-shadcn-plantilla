// Number formatting for data screens. Each project sets its locale and
// currency here; everything else reads these two constants.

export const APP_LOCALE = "es-GT"
export const APP_CURRENCY = "GTQ"

const money = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const moneyCompact = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
})

const decimal = new Intl.NumberFormat(APP_LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integer = new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: 0 })

const percent = new Intl.NumberFormat(APP_LOCALE, {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** Q1,234.50 */
export function formatMoney(value: number) {
  return money.format(value)
}

/** Q1.2 M: for chart labels where space is tight. */
export function formatMoneyCompact(value: number) {
  return moneyCompact.format(value)
}

/** 1,234.50: amounts in a table whose header already names the currency. */
export function formatDecimal(value: number) {
  return decimal.format(value)
}

/** 1,234 */
export function formatInteger(value: number) {
  return integer.format(value)
}

/** Takes a ratio: 0.381 → 38.1 % */
export function formatPercent(ratio: number) {
  return percent.format(ratio)
}
