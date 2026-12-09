"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRightIcon, MenuIcon } from "lucide-react"

import { isActive, mainNav } from "@/lib/nav"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

function MobileLink({
  href,
  pathname,
  onNavigate,
  exact = false,
  children,
}: {
  href: string
  pathname: string
  onNavigate: () => void
  exact?: boolean
  children: React.ReactNode
}) {
  const active = isActive(pathname, href, { exact })
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "block rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted",
        active ? "font-medium text-foreground" : "text-muted-foreground"
      )}
    >
      {children}
    </Link>
  )
}

export function MobileNav({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false)
  // Titles of the expanded groups. Controlled (not `defaultOpen`) because this
  // component stays mounted across navigations in the root layout.
  const [openGroups, setOpenGroups] = React.useState<string[]>([])
  const pathname = usePathname()
  const close = () => setOpen(false)

  function onSheetOpenChange(next: boolean) {
    if (next) {
      // Each time the sheet opens, expand only the group holding the current page.
      setOpenGroups(
        mainNav
          .filter((i) => i.items?.some((sub) => isActive(pathname, sub.href)))
          .map((i) => i.title)
      )
    }
    setOpen(next)
  }

  function toggleGroup(title: string, next: boolean) {
    setOpenGroups((groups) =>
      next ? [...groups, title] : groups.filter((t) => t !== title)
    )
  }

  return (
    <Sheet open={open} onOpenChange={onSheetOpenChange}>
      <SheetTrigger
        render={
          <Button
            variant="header"
            size="icon-xl"
            className={cn("rounded-full", className)}
          />
        }
      >
        <MenuIcon />
        <span className="sr-only">Abrir menú</span>
      </SheetTrigger>
      <SheetContent side="right">
        {/* Same box as SiteHeader: an h-14 row with border-b added outside it
            (box-content), so this divider lines up with the page header's. */}
        <SheetHeader className="box-content h-14 shrink-0 justify-center border-b px-4 py-0">
          <SheetTitle>
            <Link
              href="/"
              onClick={close}
              className="flex w-fit items-center gap-2 font-semibold"
            >
              <Logo size={20} aria-hidden />
              {siteConfig.name}
            </Link>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 overflow-y-auto px-4 pt-4 pb-6">
          {mainNav.map((item) => {
            if (item.items) {
              const groupActive = item.items.some((sub) =>
                isActive(pathname, sub.href)
              )
              return (
                <Collapsible
                  key={item.title}
                  open={openGroups.includes(item.title)}
                  onOpenChange={(next) => toggleGroup(item.title, next)}
                >
                  <CollapsibleTrigger
                    className={cn(
                      "group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted",
                      groupActive
                        ? "font-medium text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {item.title}
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="size-4 transition-transform duration-200 group-data-panel-open:rotate-90"
                    />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-1 ml-2 flex flex-col border-l pl-2">
                    {item.items.map((sub) => (
                      <MobileLink
                        key={sub.href}
                        href={sub.href!}
                        pathname={pathname}
                        onNavigate={close}
                        exact
                      >
                        {sub.title}
                      </MobileLink>
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              )
            }
            return (
              <MobileLink
                key={item.title}
                href={item.href!}
                pathname={pathname}
                onNavigate={close}
              >
                {item.title}
              </MobileLink>
            )
          })}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
