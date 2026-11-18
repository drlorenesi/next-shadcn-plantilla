import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Playground</h1>
      <p className="text-sm text-muted-foreground">
        Un diseño de prueba con encabezado fijo, navegación con menús
        desplegables, selector de tema y un pie de página que se queda abajo.
        Presiona <kbd>d</kbd> para cambiar al modo oscuro.
      </p>
      <div className="flex gap-2">
        <Link href="/docs" className={buttonVariants()}>
          Leer la documentación
        </Link>
        <Link
          href="/pagina-larga"
          className={buttonVariants({ variant: "outline" })}
        >
          Página larga
        </Link>
      </div>
    </div>
  )
}
