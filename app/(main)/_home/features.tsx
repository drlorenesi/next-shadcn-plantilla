import Link from "next/link"
import {
  BookOpenIcon,
  CircleAlertIcon,
  DownloadIcon,
  ChartColumnIcon,
  DatabaseIcon,
  LayoutGridIcon,
  LockKeyholeIcon,
  type LucideIcon,
  SendIcon,
} from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Feature = {
  title: string
  description: string
  href: string
  icon: LucideIcon
}

const BASE_FEATURES: Feature[] = [
  {
    title: "Componentes",
    description:
      "Alertas, diálogos, pestañas, imágenes, buscadores, carga de archivos y más, con sus variantes.",
    href: "/bloques",
    icon: LayoutGridIcon,
  },
  {
    title: "Formularios",
    description:
      "Validados en el navegador para responder al instante, y otra vez en el servidor.",
    href: "/contacto",
    icon: SendIcon,
  },
  {
    title: "Acceso",
    description:
      "Iniciar sesión, registro, recuperar la contraseña y verificar un código, listos para conectar.",
    href: "/login",
    icon: LockKeyholeIcon,
  },
  {
    title: "Errores y 404",
    description:
      "Páginas claras cuando algo falla o no existe, sin perder el menú.",
    href: "/bloques#paginas-de-error",
    icon: CircleAlertIcon,
  },
  {
    title: "App instalable",
    description:
      "Se instala en el teléfono o la computadora, con su ícono y sus colores.",
    href: "/docs/temas#app-instalable",
    icon: DownloadIcon,
  },
  {
    title: "Documentación",
    description:
      "Cómo instalarla, qué borrar o reemplazar al empezar, y cómo cambiar el tema.",
    href: "/docs",
    icon: BookOpenIcon,
  },
]

// Demo: links into the fictional store. Delete with the demo (README,
// "Starting a project"); the home page is rewritten per project anyway.
const DEMO_FEATURES: Feature[] = [
  {
    title: "Reportes",
    description:
      "Gráficas, indicadores y tablas con búsqueda y exportación, filtrados por fechas en la URL.",
    href: "/reportes/tendencia-de-ventas",
    icon: ChartColumnIcon,
  },
  {
    title: "Catálogos",
    description:
      "Crear, editar y eliminar registros, con listas desplegables y un precio calculado.",
    href: "/catalogos/productos",
    icon: DatabaseIcon,
  },
]

const FEATURES = [...BASE_FEATURES, ...DEMO_FEATURES]

export function Features() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {FEATURES.map(({ title, description, href, icon: Icon }) => (
        <li key={href} className="flex">
          {/* The title link stretches over the whole card (after:inset-0),
              so the card is one click target with one accessible name. */}
          <Card className="relative flex-1 transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/30 has-[a:hover]:bg-muted/50">
            <CardHeader>
              <div className="mb-2 flex size-8 items-center justify-center rounded-md bg-muted">
                <Icon className="size-4" aria-hidden />
              </div>
              <CardTitle>
                <Link
                  href={href}
                  className="outline-none after:absolute after:inset-0"
                >
                  {title}
                </Link>
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
  )
}
