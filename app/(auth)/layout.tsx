import Link from "next/link"

import { Logo } from "@/components/logo"
import { ModeToggle } from "@/components/mode-toggle"
import { siteConfig } from "@/lib/site"

// Centered-card layout for auth pages: no site header, nav or footer.
// The logo link is the way back home. In light mode --card and --background
// are both white, so the page uses bg-muted to set the card apart. Dark mode
// keeps bg-background, which is already darker than --card.
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10 dark:bg-background">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          href="/"
          className="flex items-center gap-2 self-center text-sm font-semibold"
        >
          <Logo size={20} aria-hidden />
          {siteConfig.name}
        </Link>
        {children}
      </div>
    </main>
  )
}
