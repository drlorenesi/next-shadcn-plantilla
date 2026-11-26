// Small pieces shared by this report's line charts: points with period
// labels, the tooltip frame, line keys and the legend.

import type * as React from "react"
import { cn } from "cn"

import {
  periodAxisLabel,
  periodPartial,
  periodTitle,
} from "@/components/report-chart/periods"
import { formatPercent } from "@/lib/format"
import type { Granularity, TrendPeriod } from "@/lib/reports/types"

export type TrendPoint = TrendPeriod & {
  label: string
  title: string
  span?: string
  partial?: string
}

export function toPoints(rows: TrendPeriod[], granularity: Granularity) {
  return rows.map((row): TrendPoint => ({
    ...row,
    label: periodAxisLabel(row, granularity),
    ...periodTitle(row, granularity),
    partial: periodPartial(row),
  }))
}

/** Axis width: narrower on phones so the plot keeps its room. */
export const AXIS_WIDTH = { wide: 72, narrow: 56 }

/** Line marks: 2px, round joins; a dot only on hover, ringed in the card. */
export const LINE = {
  strokeWidth: 2,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  dot: false,
  activeDot: { r: 4, strokeWidth: 2, stroke: "var(--card)" },
  isAnimationActive: false,
} as const

/** Dashes mean "goal, forecast or threshold", never plain data. */
export const DASH = "5 4"

/** A short stroke of the series' line: tooltips and legends key lines this way. */
export function LineKey({
  color,
  dashed,
}: {
  color: string
  dashed?: boolean
}) {
  return (
    <svg aria-hidden="true" width="14" height="4" className="shrink-0">
      <line
        x1="1"
        y1="2"
        x2="13"
        y2="2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={dashed ? "3 3" : undefined}
      />
    </svg>
  )
}

export function ChartLegend({
  items,
}: {
  items: { name: string; color: string; dashed?: boolean; area?: boolean }[]
}) {
  return (
    <ul
      className="flex flex-wrap justify-center gap-x-4 gap-y-1.5"
      aria-label="Leyenda"
    >
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-1.5">
          <LineKey color={item.color} dashed={item.dashed} />
          {item.name}
        </li>
      ))}
    </ul>
  )
}

export function TooltipFrame({
  point,
  children,
}: {
  point: TrendPoint
  children: React.ReactNode
}) {
  return (
    <div className="grid min-w-56 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div>
        <div className="font-medium first-letter:uppercase">{point.title}</div>
        {point.span && (
          <div className="text-muted-foreground">{point.span}</div>
        )}
        {point.partial && (
          <div className="text-muted-foreground">
            Periodo parcial: {point.partial}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}

export function TooltipRow({
  color,
  dashed,
  name,
  value,
}: {
  color?: string
  dashed?: boolean
  name: string
  value: string
}) {
  return (
    <div className="flex items-center gap-2 tabular-nums">
      {color ? (
        <LineKey color={color} dashed={dashed} />
      ) : (
        <span className="w-3.5" />
      )}
      <span className="flex-1 text-muted-foreground">{name}</span>
      <span>{value}</span>
    </div>
  )
}

/** "▲ 8.3 %" / "▼ 2.1 %": the arrow carries the direction, not only color. */
export function Change({ ratio }: { ratio: number | null }) {
  if (ratio === null || !Number.isFinite(ratio)) return <span>—</span>
  const up = ratio >= 0
  return (
    <span className={cn(up ? "text-success" : "text-destructive")}>
      {up ? "▲" : "▼"} {formatPercent(Math.abs(ratio))}
    </span>
  )
}

/** sales / prior − 1, or null when there's nothing to compare. */
export function changeRatio(sales: number | null, prior: number) {
  return sales === null || !prior ? null : sales / prior - 1
}
