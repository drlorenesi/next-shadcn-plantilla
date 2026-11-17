import Link from "next/link"

import { MainNav } from "@/components/main-nav"
import { MobileNav } from "@/components/mobile-nav"
import { ModeToggle } from "@/components/mode-toggle"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container-wrapper flex h-14 items-center gap-2">
        <MobileNav className="md:hidden" />
        <Link href="/" className="mr-4 text-sm font-semibold">
          Playground
        </Link>
        <MainNav className="hidden md:flex" />
        <div className="ml-auto flex items-center gap-1">
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
