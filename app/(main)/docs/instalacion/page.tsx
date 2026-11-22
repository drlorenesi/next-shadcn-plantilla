import type { Metadata } from "next"

export const metadata: Metadata = { title: "Instalación" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Instalación</h1>
      <p className="text-sm text-muted-foreground">
        Pon el proyecto en marcha en tu computadora.
      </p>
    </div>
  )
}
