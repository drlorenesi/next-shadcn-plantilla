import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

import { Features } from "./_home/features"
import { Showcase } from "./_home/showcase"

// Plantilla's own landing page. Each project rewrites it (README, "Starting a
// project"): delete `_home/` along with this content. It's the one page that
// uses a larger hero instead of PageHeader.

export default function Page() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex max-w-3xl flex-col items-start gap-4 pt-4 lg:pt-8">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Un punto de partida para tu sitio o tu aplicación
        </h1>
        <p className="max-w-2xl text-sm/6 text-pretty text-muted-foreground sm:text-base/7">
          Plantilla trae resuelto lo que casi todo proyecto con Next.js y
          shadcn/ui necesita: la estructura de las páginas, componentes,
          formularios validados en el servidor, modo oscuro y app instalable.
          Empieza por lo que hace único a tu proyecto.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/docs" className={buttonVariants({ size: "xl" })}>
            Leer la documentación
          </Link>
          <Link
            href="/bloques"
            className={buttonVariants({ size: "xl", variant: "outline" })}
          >
            Ver los componentes
          </Link>
        </div>
      </section>

      <section aria-labelledby="vista-previa" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="vista-previa"
            className="text-lg font-semibold tracking-tight"
          >
            Así se ve una pantalla
          </h2>
          <p className="text-sm text-muted-foreground">
            Componentes reales con datos de ejemplo, en la densidad compacta
            pensada para pantallas con muchos datos. Presiona{" "}
            <kbd className="rounded border bg-muted px-1 font-mono text-xs">
              d
            </kbd>{" "}
            para cambiar entre modo claro y oscuro.
          </p>
        </div>
        <Showcase />
      </section>

      <section aria-labelledby="que-incluye" className="flex flex-col gap-4">
        <h2 id="que-incluye" className="text-lg font-semibold tracking-tight">
          Qué incluye
        </h2>
        <Features />
      </section>
    </div>
  )
}
