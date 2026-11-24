import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * Loading placeholder shaped like a report's results: period, stats, chart,
 * table. A fragment with the same grid placement as the
 * results (see `ReportPage`), so nothing jumps when they arrive.
 */
export function ReportSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-1.5 lg:col-start-1 lg:row-start-2">
        <Skeleton className="h-4 w-72 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div
        className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-2"
        aria-busy="true"
      >
        <span className="sr-only" role="status">
          Cargando reporte…
        </span>
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} size="sm">
            <CardContent className="flex flex-col gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-32 max-w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="lg:col-span-2">
        <CardHeader>
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardContent className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </CardContent>
      </Card>
    </>
  )
}
