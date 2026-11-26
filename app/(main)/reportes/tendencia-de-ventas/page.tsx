import type { Metadata } from "next"

import { ReportPage } from "@/components/report-page"

import { TrendResults } from "./results"

export const metadata: Metadata = { title: "Tendencia de ventas" }

export default async function Page(
  props: PageProps<"/reportes/tendencia-de-ventas">
) {
  return (
    <ReportPage
      title="Tendencia de ventas"
      description="Venta, meta y margen en el tiempo, comparados con el año anterior."
      searchParams={await props.searchParams}
    >
      {(range) => <TrendResults range={range} />}
    </ReportPage>
  )
}
