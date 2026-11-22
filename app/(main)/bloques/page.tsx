import type { Metadata } from "next"

export const metadata: Metadata = { title: "Bloques" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Bloques</h1>
      <p className="text-sm text-muted-foreground">
        Página corta: el pie de página debe quedar al fondo de la ventana.
      </p>
    </div>
  )
}
