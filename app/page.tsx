import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Playground</h1>
      <p className="text-sm text-muted-foreground">
        A test layout with a sticky header, dropdown navigation, a theme toggle
        and a footer that stays at the bottom. Press <kbd>d</kbd> to toggle dark
        mode.
      </p>
      <div className="flex gap-2">
        <Link href="/docs" className={buttonVariants()}>
          Read the docs
        </Link>
        <Link href="/long" className={buttonVariants({ variant: "outline" })}>
          Long page
        </Link>
      </div>
    </div>
  )
}
