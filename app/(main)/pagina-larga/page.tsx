import type { Metadata } from "next"

export const metadata: Metadata = { title: "Página larga" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Página larga</h1>
      {Array.from({ length: 40 }, (_, i) => (
        <p key={i} className="text-sm text-muted-foreground">
          Párrafo {i + 1}. Esta página es larga a propósito, para que puedas
          comprobar que el encabezado se queda arriba al desplazarte y que el
          pie de página solo aparece al final.
        </p>
      ))}
    </div>
  )
}
