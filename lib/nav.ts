export type NavItem = {
  title: string
  href?: string
  description?: string
  items?: NavItem[]
}

export const mainNav: NavItem[] = [
  { title: "Home", href: "/" },
  {
    title: "Docs",
    items: [
      { title: "Introduction", href: "/docs", description: "What this playground is and how it's organized." },
      { title: "Installation", href: "/docs/installation", description: "Get the project running locally." },
      { title: "Theming", href: "/docs/theming", description: "Colors, dark mode and CSS variables." },
    ],
  },
  {
    title: "Components",
    items: [
      { title: "Button", href: "/components/button", description: "Clickable actions in several variants." },
      { title: "Card", href: "/components/card", description: "A container for grouped content." },
    ],
  },
  { title: "Blocks", href: "/blocks" },
  { title: "Long page", href: "/long" },
]

/** True when `href` is the current page, or a parent of it (except "/"). */
export function isActive(pathname: string, href?: string) {
  if (!href) return false
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}
