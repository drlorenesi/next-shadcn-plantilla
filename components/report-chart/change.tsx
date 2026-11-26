import { cn } from "cn"

import { formatPercent } from "@/lib/format"

/** current / prior − 1, or null when there's nothing to compare. */
export function changeRatio(current: number | null, prior: number) {
  return current === null || !prior ? null : current / prior - 1
}

/**
 * "▲ 8.3 %" / "▼ 2.1 %". The arrow carries the direction, so it never
 * relies on the green/red color alone.
 */
export function Change({
  ratio,
  className,
}: {
  ratio: number | null
  className?: string
}) {
  if (ratio === null || !Number.isFinite(ratio)) {
    return <span className={className}>—</span>
  }
  const up = ratio >= 0
  return (
    <span className={cn(up ? "text-success" : "text-destructive", className)}>
      {up ? "▲" : "▼"} {formatPercent(Math.abs(ratio))}
    </span>
  )
}
