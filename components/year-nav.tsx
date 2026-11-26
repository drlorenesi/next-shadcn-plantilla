import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { MIN_COMPARISON_YEAR } from "@/lib/reports/params"

/**
 * Previous/next year as plain links (?anio=…) for year-based reports: they
 * work before the page hydrates, and each year is a shareable URL. The
 * current year has no `anio`, so the bare route always shows it.
 */
export function YearNav({
  basePath,
  year,
  currentYear,
  label = `${year} vs. ${year - 1}`,
}: {
  /** The report's route, e.g. "/reportes/comparativo-anual". */
  basePath: string
  year: number
  currentYear: number
  /** What the center shows; defaults to "2026 vs. 2025". */
  label?: string
}) {
  const href = (y: number) =>
    y === currentYear ? basePath : `${basePath}?anio=${y}`
  const prev = year > MIN_COMPARISON_YEAR ? year - 1 : null
  const next = year < currentYear ? year + 1 : null
  const button = buttonVariants({ variant: "outline", size: "icon-lg" })

  return (
    <nav aria-label="Año" className="flex items-center gap-2">
      {prev ? (
        <Link href={href(prev)} className={button} aria-label={`Ver ${prev}`}>
          <ChevronLeftIcon />
        </Link>
      ) : (
        <span className={button} aria-hidden="true">
          <ChevronLeftIcon className="opacity-50" />
        </span>
      )}
      <span className="min-w-28 text-center text-sm font-medium tabular-nums">
        {label}
      </span>
      {next ? (
        <Link href={href(next)} className={button} aria-label={`Ver ${next}`}>
          <ChevronRightIcon />
        </Link>
      ) : (
        <span className={button} aria-hidden="true">
          <ChevronRightIcon className="opacity-50" />
        </span>
      )}
    </nav>
  )
}
