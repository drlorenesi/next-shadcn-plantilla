import type { Metadata } from "next"

export const metadata: Metadata = { title: "Long page" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Long page</h1>
      {Array.from({ length: 40 }, (_, i) => (
        <p key={i} className="text-sm text-muted-foreground">
          Paragraph {i + 1}. This page is long on purpose, so you can check
          that the header stays at the top while scrolling and the footer only
          shows up at the end.
        </p>
      ))}
    </div>
  )
}
