import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { mainNav, type NavItem } from "@/lib/nav"
import { cn } from "@/lib/utils"

// Building blocks for the template's own documentation pages (/docs/…).
// Docs are reading pages, so they use comfortable text (text-sm/7) rather
// than the compact density of data screens.

export type TocItem = { id: string; label: string }

/**
 * A docs page: title block, the content, an "En esta página" list (beside
 * the content from xl, above it below that) and previous/next links taken
 * from the "Docs" menu in lib/nav.ts, so they follow its order.
 */
export function DocsPage({
  href,
  title,
  description,
  toc,
  children,
}: {
  /** This page's href, as listed in the Docs menu. */
  href: string
  title: string
  description: string
  toc: TocItem[]
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={title}
        description={description}
        className="max-w-3xl"
      />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,48rem)_13rem] xl:justify-between">
        <div className="flex min-w-0 flex-col gap-10">
          <TableOfContents toc={toc} className="xl:hidden" />
          <article className="flex min-w-0 flex-col gap-12 text-sm/7">
            {children}
          </article>
          <DocsPager href={href} />
        </div>
        <aside className="hidden xl:block">
          <TableOfContents toc={toc} className="sticky top-20" />
        </aside>
      </div>
    </div>
  )
}

function TableOfContents({
  toc,
  className,
}: {
  toc: TocItem[]
  className?: string
}) {
  return (
    <nav
      aria-label="En esta página"
      className={cn("flex flex-col gap-2 text-sm", className)}
    >
      <p className="font-medium">En esta página</p>
      <ul className="flex flex-col gap-1.5 text-muted-foreground">
        {toc.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** A top-level section. Its heading links to itself, for sharing. */
export function DocsSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      {/* scroll-mt clears the sticky header (h-14) when jumping here. */}
      <h2
        id={id}
        className="group scroll-mt-20 text-xl font-semibold tracking-tight"
      >
        <a href={`#${id}`}>
          {title}
          <span
            aria-hidden
            className="ml-2 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
          >
            #
          </span>
        </a>
      </h2>
      {children}
    </section>
  )
}

export function DocsSubsection({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 id={id} className="scroll-mt-20 text-base font-semibold">
        {title}
      </h3>
      {children}
    </div>
  )
}

/** Inline code: file names, commands, identifiers. Never auto-translated. */
export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code
      translate="no"
      className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.85em] wrap-break-word"
    >
      {children}
    </code>
  )
}

/** A command or snippet on its own lines. Scrolls sideways on phones. */
export function CodeBlock({ children }: { children: string }) {
  return (
    <pre
      translate="no"
      className="overflow-x-auto rounded-lg border bg-muted/50 px-4 py-3 font-mono text-xs/6"
    >
      <code>{children}</code>
    </pre>
  )
}

export function DocsList({
  ordered = false,
  children,
}: {
  ordered?: boolean
  children: React.ReactNode
}) {
  const Tag = ordered ? "ol" : "ul"
  return (
    <Tag
      className={cn(
        "flex flex-col gap-2 pl-5 marker:text-muted-foreground",
        ordered ? "list-decimal" : "list-disc"
      )}
    >
      {children}
    </Tag>
  )
}

/** A link to another page of this site. */
export function DocsLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="font-medium underline underline-offset-4 transition-colors hover:text-muted-foreground"
    >
      {children}
    </Link>
  )
}

function docsPages(): NavItem[] {
  const docs = mainNav.find((item) => item.title === "Docs")
  return docs?.items?.filter((item) => item.href) ?? []
}

function DocsPager({ href }: { href: string }) {
  const pages = docsPages()
  const index = pages.findIndex((page) => page.href === href)
  const previous = index > 0 ? pages[index - 1] : undefined
  const next = index >= 0 ? pages[index + 1] : undefined
  if (!previous && !next) return null

  return (
    <nav
      aria-label="Páginas de la documentación"
      className="flex flex-wrap justify-between gap-4 border-t pt-6 text-sm"
    >
      {previous?.href ? (
        <Link
          href={previous.href}
          className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" aria-hidden />
          <span>
            <span className="sr-only">Anterior: </span>
            {previous.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next?.href && (
        <Link
          href={next.href}
          className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>
            <span className="sr-only">Siguiente: </span>
            {next.title}
          </span>
          <ChevronRightIcon className="size-4" aria-hidden />
        </Link>
      )}
    </nav>
  )
}
