import type { Metadata } from "next"

import { ReportPage } from "@/components/report-page"

import { CategoryResults } from "./results"

export const metadata: Metadata = { title: "Ventas por categoría" }

export default async function Page(
  props: PageProps<"/reportes/ventas-por-categoria">
) {
  return (
    <ReportPage
      title="Ventas por categoría"
      description="Venta, utilidad y evolución de cada categoría en el periodo."
      searchParams={await props.searchParams}
    >
      {(range) => <CategoryResults range={range} />}
    </ReportPage>
  )
}
