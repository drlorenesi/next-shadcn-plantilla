import type { Metadata } from "next"

import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Botón" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Botón</h1>
      <p className="text-sm text-muted-foreground">
        Acciones en varias variantes.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button>Predeterminado</Button>
        <Button variant="secondary">Secundario</Button>
        <Button variant="outline">Contorno</Button>
        <Button variant="ghost">Fantasma</Button>
      </div>
    </div>
  )
}
