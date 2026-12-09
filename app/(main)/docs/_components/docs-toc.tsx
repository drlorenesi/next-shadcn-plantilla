"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type TocItem = { id: string; label: string }

// A section counts as "current" once its heading is above this line. It sits
// just below where a jump lands the heading (scroll-mt-20 from lg, scroll-mt-30
// below it, under the "En esta página" bar), so the clicked item lights up.
const ACTIVE_OFFSET = 128

/**
 * The id of the section being read: the last heading above ACTIVE_OFFSET, or
 * the last one once the page bottom is reached (short final sections never
 * reach the line). Undefined before the first heading.
 */
function useActiveSection(ids: string[]) {
  const [active, setActive] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const atBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
        let current: string | undefined
        for (const id of ids) {
          const el = document.getElementById(id)
          if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET)
            current = id
        }
        if (atBottom && ids.length > 0) current = ids[ids.length - 1]
        setActive(current)
      })
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("hashchange", update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("hashchange", update)
    }
  }, [ids])

  return active
}

function TocLinks({
  toc,
  active,
  onNavigate,
}: {
  toc: TocItem[]
  active: string | undefined
  onNavigate?: () => void
}) {
  return (
    <ul className="flex flex-col border-l">
      {toc.map((item) => {
        const current = item.id === active
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onNavigate}
              aria-current={current ? "location" : undefined}
              className={cn(
                "-ml-px block border-l py-1 pl-3 leading-snug text-muted-foreground transition-colors hover:text-foreground",
                current
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent"
              )}
            >
              {item.label}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function useActive(toc: TocItem[]) {
  const ids = React.useMemo(() => toc.map((item) => item.id), [toc])
  return useActiveSection(ids)
}

/**
 * "En esta página" below lg: a bar that sticks under the site header, names
 * the current section and opens the full list. Place it as the first child of
 * the content column (sticky stays within its parent).
 */
export function DocsTocBar({ toc }: { toc: TocItem[] }) {
  const active = useActive(toc)
  const [open, setOpen] = React.useState(false)
  const activeLabel = toc.find((item) => item.id === active)?.label

  return (
    <div className="sticky top-14 z-40 -mx-4 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 md:-mx-6 md:px-6 lg:hidden">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="flex h-10 w-full items-center gap-2 text-left text-sm outline-none focus-visible:underline">
          <span className="shrink-0 font-medium">En esta página</span>
          {activeLabel && (
            <>
              <span aria-hidden className="text-muted-foreground">
                /
              </span>
              <span className="min-w-0 truncate text-muted-foreground">
                {activeLabel}
              </span>
            </>
          )}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "ml-auto size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={0}
          className="max-h-[60svh] w-(--anchor-width) overflow-y-auto p-3 text-sm"
        >
          <nav aria-label="En esta página">
            <TocLinks
              toc={toc}
              active={active}
              onNavigate={() => setOpen(false)}
            />
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  )
}

/**
 * "En esta página" from lg: a sidebar that stays in view while the page
 * scrolls (and scrolls itself if taller than the screen).
 */
export function DocsTocSidebar({ toc }: { toc: TocItem[] }) {
  const active = useActive(toc)

  return (
    <aside className="hidden lg:block">
      <nav
        aria-label="En esta página"
        className="sticky top-20 flex max-h-[calc(100svh-6rem)] flex-col gap-3 overflow-y-auto text-sm"
      >
        <p className="font-medium">En esta página</p>
        <TocLinks toc={toc} active={active} />
        <a
          href="#top"
          className="pl-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Volver arriba
        </a>
      </nav>
    </aside>
  )
}
