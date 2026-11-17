"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { MenuIcon } from "lucide-react"

import { isActive, mainNav } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
  children,
}: {
  href: string
  pathname: string
  onNavigate: () => void
  children: React.ReactNode
}) {
  const active = isActive(pathname, href)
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
  const pathname = usePathname()
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className={className} />}
      >
        <MenuIcon />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Playground</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-4 overflow-y-auto px-4 pb-6">
          {mainNav.map((item) =>
            item.items ? (
              <div key={item.title} className="flex flex-col gap-1">
                <p className="px-2 text-xs font-medium text-muted-foreground uppercase">
                  {item.title}
                </p>
                <div className="flex flex-col border-l pl-2 ml-2">
                  {item.items.map((sub) => (
                    <MobileLink
                      key={sub.href}
                      href={sub.href!}
                      pathname={pathname}
                      onNavigate={close}
                    >
                      {sub.title}
                    </MobileLink>
                  ))}
                </div>
              </div>
            ) : (
              <MobileLink
                key={item.title}
                href={item.href!}
                pathname={pathname}
                onNavigate={close}
              >
                {item.title}
              </MobileLink>
            )
          )}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
