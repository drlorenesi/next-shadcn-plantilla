// Table export helpers (browser side). Numbers are written raw (1234.5, not
// "Q1,234.50") so spreadsheets treat them as numbers.

type Cell = string | number | null | undefined

function csvCell(value: Cell) {
  if (value == null) return ""
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * CSV text with a UTF-8 byte order mark, which Excel needs to read accents
 * (otherwise "Exportación" opens as "ExportaciÃ³n").
 */
export function toCsv(headers: string[], rows: Cell[][]) {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(","))
  return "﻿" + lines.join("\r\n")
}

/** Tab-separated text: what spreadsheets expect when pasting a range. */
export function toTsv(headers: string[], rows: Cell[][]) {
  const clean = (value: Cell) =>
    value == null ? "" : String(value).replace(/[\t\r\n]+/g, " ")
  return [headers, ...rows].map((row) => row.map(clean).join("\t")).join("\n")
}

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
