import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/lib/site"

// Placeholder home page of a plain project: replace it with your own. Like the
// template's, it uses a larger hero instead of PageHeader.

const TEMPLATE_REPO = "{{templateRepo}}"
const SHOWCASE_URL = "{{showcaseUrl}}"

const STARTING_POINTS = [
  {
    href: "/contacto",
    title: "Formulario de contacto",
    description:
      "Un formulario validado en el navegador y en el servidor, con su acción.",
  },
  {
    href: "/login",
    title: "Páginas de acceso",
    description:
      "Inicio de sesión, registro y recuperación de contraseña, listas para conectar.",
  },
]

export default function Page() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex max-w-3xl flex-col items-start gap-4 pt-4 lg:pt-8">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {siteConfig.name}
        </h1>
        <p className="max-w-2xl text-sm/6 text-pretty text-muted-foreground sm:text-base/7">
          Este proyecto empezó desde Plantilla, con la estructura de las
          páginas, los componentes base, el modo oscuro y la app instalable.
          Reemplaza esta página con la tuya.
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${SHOWCASE_URL}/bloques`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ size: "xl" })}
          >
            Ver los componentes
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
          <a
            href={TEMPLATE_REPO}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ size: "xl", variant: "outline" })}
          >
            Ver el código de la plantilla
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </div>
      </section>

      <section aria-labelledby="para-empezar" className="flex flex-col gap-4">
        <h2 id="para-empezar" className="text-lg font-semibold tracking-tight">
          Para empezar
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {STARTING_POINTS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex h-full flex-col gap-1 rounded-lg border bg-card p-4 transition-colors hover:bg-muted"
              >
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground">
                  {item.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
