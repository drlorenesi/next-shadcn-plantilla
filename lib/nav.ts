export type NavItem = {
  title: string
  href?: string
  description?: string
  items?: NavItem[]
}

export const mainNav: NavItem[] = [
  // plain:remove-start
  {
    title: "Docs",
    items: [
      {
        title: "Introducción",
        href: "/docs",
        description: "Qué es esta plantilla y cómo está organizado.",
      },
      {
        title: "Instalación",
        href: "/docs/instalacion",
        description: "Pon el proyecto en marcha en tu computadora.",
      },
      {
        title: "Temas",
        href: "/docs/temas",
        description: "Colores, modo oscuro y variables CSS.",
      },
      {
        title: "Bases de datos",
        href: "/docs/bases-de-datos",
        description: "Módulos de conexión opcionales y cómo usarlos.",
      },
      {
        title: "Correo",
        href: "/docs/correo",
        description: "Envío opcional por SMTP para contacto y acceso.",
      },
      {
        title: "Lo que no incluye",
        href: "/docs/que-no-incluye",
        description: "Lo que se deja fuera a propósito, y por qué.",
      },
      {
        title: "Mantener la plantilla",
        href: "/docs/mantenimiento",
        description: "Versiones, publicación y el proyecto limpio.",
      },
    ],
  },
  {
    title: "Reportes",
    items: [
      {
        title: "Ventas por canal",
        href: "/reportes/ventas-por-canal",
        description: "Ventas, notas de crédito y total neto por canal.",
      },
      {
        title: "Estacionalidad por canal",
        href: "/reportes/estacionalidad-por-canal",
        description: "Qué meses son fuertes o flojos para cada canal.",
      },
      {
        title: "Ventas por producto",
        href: "/reportes/ventas-por-producto",
        description: "Unidades, venta y utilidad de cada producto.",
      },
      {
        title: "Ventas por categoría",
        href: "/reportes/ventas-por-categoria",
        description: "Venta y utilidad por categoría, en el tiempo.",
      },
      {
        title: "Tendencia de ventas",
        href: "/reportes/tendencia-de-ventas",
        description: "Venta vs. año anterior, avance de meta y margen.",
      },
      {
        title: "Comparativo anual",
        href: "/reportes/comparativo-anual",
        description: "Venta de cada mes contra el mismo mes del año anterior.",
      },
    ],
  },
  {
    title: "Catálogos",
    items: [
      {
        title: "Productos",
        href: "/catalogos/productos",
        description: "Datos de cada producto y su regla de precio.",
      },
      {
        title: "Categorías",
        href: "/catalogos/categorias",
        description: "Agrupan productos y fijan su margen meta.",
      },
    ],
  },
  { title: "Bloques", href: "/bloques" },
  // plain:remove-end
  { title: "Contacto", href: "/contacto" },
]

/** One step of a breadcrumb. No `href` means plain text. */
export type Crumb = { label: string; href?: string }

/**
 * The menu path to `href`, for `PageBreadcrumb`: a dropdown's title (no link,
 * since sections like "Catálogos" have no page) and then the item itself.
 * Append the current page after it:
 * `[...navTrail("/catalogos/productos"), { label: product.code }]`.
 */
export function navTrail(href: string, items = mainNav): Crumb[] {
  for (const item of items) {
    if (item.href === href) return [{ label: item.title, href: item.href }]
    if (item.items) {
      const trail = navTrail(href, item.items)
      if (trail.length) {
        return [{ label: item.title, href: item.href }, ...trail]
      }
    }
  }
  return []
}

/**
 * True when `href` is the current page, or (unless `exact`) a parent of it.
 * Use `exact` for leaf links in a submenu, where a parent href such as
 * "/docs" must not stay active on "/docs/temas".
 */
export function isActive(
  pathname: string,
  href?: string,
  { exact = false }: { exact?: boolean } = {}
) {
  if (!href) return false
  if (exact || href === "/") return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}
