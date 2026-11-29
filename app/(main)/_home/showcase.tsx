import { CircleCheckIcon, InfoIcon } from "lucide-react"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatInteger, formatMoney, formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"

import { ShowcaseForm } from "./showcase-form"

// Real components with static placeholder content: a preview of what an app
// screen built from the template looks like. Nothing here reads `data/`
// (base code doesn't import the demo), so it survives deleting the demo.

const KPIS = [
  { label: "Venta del mes", value: formatMoney(1284500), change: 0.083 },
  { label: "Margen bruto", value: formatPercent(0.234), change: 0.012 },
  { label: "Pedidos", value: formatInteger(1942), change: -0.021 },
]

// Weekly sales in thousands; the last week is still in progress.
const WEEKS = [
  212, 236, 228, 251, 247, 263, 240, 272, 288, 279, 301, 164,
] as const

function Change({ ratio }: { ratio: number }) {
  const up = ratio >= 0
  return (
    <span className={up ? "text-success" : "text-destructive"}>
      {up ? "▲" : "▼"} {formatPercent(Math.abs(ratio))}
    </span>
  )
}

function Kpi({ label, value, change }: (typeof KPIS)[number]) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-xl tabular-nums">{value}</CardTitle>
        <CardAction className="text-xs tabular-nums">
          <Change ratio={change} />
        </CardAction>
      </CardHeader>
    </Card>
  )
}

function WeeklySales() {
  const max = Math.max(...WEEKS)
  const last = WEEKS.length - 1
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Venta por semana</CardTitle>
        <CardDescription>
          Últimas 12 semanas, en miles de quetzales. La semana en curso se ve
          más clara.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <div
          role="img"
          aria-label={`Venta semanal de las últimas 12 semanas, de Q ${WEEKS[0]} mil a Q ${WEEKS[last - 1]} mil; la semana en curso lleva Q ${WEEKS[last]} mil.`}
          className="flex min-h-40 flex-1 items-end gap-1.5"
        >
          {WEEKS.map((value, index) => (
            <div
              key={index}
              className={cn(
                "flex-1 rounded-[4px] bg-chart-1",
                index === last && "opacity-50"
              )}
              style={{ height: `${(value / max) * 100}%` }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>Hace 12 semanas</span>
          <span>Esta semana</span>
        </div>
      </CardContent>
    </Card>
  )
}

function ProductCard() {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="font-mono">LAP-1005</CardDescription>
        <CardTitle>Laptop Vértice 14&quot;</CardTitle>
        <CardAction>
          <Badge variant="secondary">Activo</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          <DescriptionItem label="Categoría">Laptops</DescriptionItem>
          <DescriptionItem label="Costo">{formatMoney(5120)}</DescriptionItem>
          <DescriptionItem label="Precio">{formatMoney(6499)}</DescriptionItem>
          <DescriptionItem label="Margen">
            {formatPercent(0.212)}
          </DescriptionItem>
          <DescriptionItem label="Actualizó">
            <span className="flex items-center gap-2">
              <Avatar size="sm">
                <AvatarFallback>AL</AvatarFallback>
              </Avatar>
              Ana López
            </span>
          </DescriptionItem>
        </DescriptionList>
      </CardContent>
    </Card>
  )
}

function Notices() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Avisos</CardTitle>
        <CardDescription>Estados que se quedan en pantalla.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Alert variant="success">
          <CircleCheckIcon />
          <AlertTitle>Importación completa</AlertTitle>
          <AlertDescription>Se agregaron 38 productos.</AlertDescription>
        </Alert>
        <Alert>
          <InfoIcon />
          <AlertTitle>Cierre de mes el viernes</AlertTitle>
          <AlertDescription>
            Registra las notas de crédito pendientes antes de esa fecha.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

export function Showcase() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {KPIS.map((kpi) => (
        <Kpi key={kpi.label} {...kpi} />
      ))}
      <WeeklySales />
      <ProductCard />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Nuevo cliente</CardTitle>
          <CardDescription>
            Etiqueta al lado del campo en pantallas anchas, encima en el
            teléfono.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ShowcaseForm />
        </CardContent>
      </Card>
      <Notices />
    </div>
  )
}
