"use client"

import * as React from "react"
import { cn } from "cn"

import { formatMoney } from "@/lib/format"
import type { ChannelSeasonalityRow } from "@/lib/reports/types"
import type { Period } from "@/lib/reports/types"

import { MONTHS, MONTHS_SHORT, formatIndex } from "./months"

/**
 * Index range the ramp spans. Beyond it the end steps repeat. 1 (a normal
 * month) lands in the middle of the ramp.
 */
const LOW = 0.5
const HIGH = 1.5
const STEPS = 10

/** Sequential blue ramp: one hue, more = stronger (see app/globals.css). */
function stepFor(index: number) {
  const t = (index - LOW) / (HIGH - LOW)
  return Math.min(STEPS, Math.max(1, Math.round(t * (STEPS - 1)) + 1))
}

type Selected = { row: number; month: number } | null

export function SeasonalityHeatmap({
  rows,
  months,
}: {
  rows: ChannelSeasonalityRow[]
  months: Period[]
}) {
  const [selected, setSelected] = React.useState<Selected>(null)
  const current = selected ? rows[selected.row] : null
  const value = selected ? (current?.sales[selected.month] ?? null) : null
  const index = selected ? (current?.index[selected.month] ?? null) : null
  const month = selected ? months[selected.month] : null
  const partial = month && month.days > 0 && month.days < month.periodDays

  return (
    <div className="flex flex-col gap-4">
      {/* Color shows the pattern; the readout below and the table carry the
          numbers (also for keyboard and screen readers). */}
      <div
        role="img"
        aria-label="Mapa de calor de la fuerza de cada mes por canal. Los montos están en la tabla."
        className="grid gap-0.5 text-xs"
        style={{
          gridTemplateColumns: "auto repeat(12, minmax(0, 1fr))",
        }}
        onPointerLeave={() => setSelected(null)}
      >
        <div />
        {MONTHS_SHORT.map((name, i) => (
          <div
            key={name}
            className={cn(
              "pb-1 text-center text-muted-foreground",
              selected?.month === i && "font-medium text-foreground"
            )}
          >
            <span className="sm:hidden">{name.charAt(0).toUpperCase()}</span>
            <span className="hidden sm:inline">{name}</span>
          </div>
        ))}
        {rows.map((row, r) => (
          <React.Fragment key={row.id}>
            <div
              className={cn(
                // Capped on phones so the cells keep their room; the readout and
                // the table show the full name.
                "max-w-24 truncate pr-2 leading-7 text-muted-foreground sm:max-w-52",
                selected?.row === r && "font-medium text-foreground"
              )}
              title={row.channel}
            >
              {row.channel}
            </div>
            {row.index.map((idx, m) => (
              <div
                key={m}
                className={cn(
                  "h-7 rounded-sm",
                  idx === null && "bg-muted/50",
                  selected?.row === r &&
                    selected.month === m &&
                    "ring-2 ring-foreground ring-offset-1 ring-offset-card"
                )}
                style={
                  idx === null
                    ? undefined
                    : { background: `var(--chart-seq-${stepFor(idx)})` }
                }
                onPointerEnter={() => setSelected({ row: r, month: m })}
                onClick={() => setSelected({ row: r, month: m })}
              />
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        {/* Readout of the hovered (or tapped) cell. */}
        <p className="min-h-5 text-sm" aria-live="polite">
          {current && month ? (
            <>
              <span className="font-medium">{current.channel}</span> ·{" "}
              {MONTHS[selected!.month].toLowerCase()}:{" "}
              {value === null || index === null ? (
                <span className="text-muted-foreground">sin ventas aún</span>
              ) : (
                <>
                  <span className="tabular-nums">{formatMoney(value)}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    ({formatIndex(index)} vs. su promedio
                    {partial
                      ? `, ${month.days} de ${month.periodDays} días`
                      : ""}
                    )
                  </span>
                </>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">
              Pasa el cursor o toca una celda para ver el detalle.
            </span>
          )}
        </p>

        {/* Scale: the ramp from a weak to a strong month. */}
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>Mes flojo</span>
          <div className="flex" aria-hidden="true">
            {Array.from({ length: STEPS }, (_, i) => (
              <span
                key={i}
                className="h-2.5 w-4 first:rounded-l-sm last:rounded-r-sm"
                style={{ background: `var(--chart-seq-${i + 1})` }}
              />
            ))}
          </div>
          <span>Mes fuerte</span>
        </div>
      </div>
    </div>
  )
}
