import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: "Plantilla",
    template: "%s · Plantilla",
  },
  description: "Una plantilla de Next.js y shadcn/ui.",
  // Icons and the manifest link come from app/ file conventions
  // (favicon.ico, icon.svg, apple-icon.png, manifest.ts). Don't add `icons` here.
  appleWebApp: {
    title: "Plantilla",
    statusBarStyle: "default",
  },
}

// theme-color tints the browser UI next to the header, so it matches --header
// in app/globals.css (hex, light/dark). It follows the OS scheme, not the
// in-app theme toggle.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f7" },
    { media: "(prefers-color-scheme: dark)", color: "#131316" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", inter.variable)}
    >
      <body>
        <ThemeProvider>
          <div className="flex min-h-svh flex-col">
            <SiteHeader />
            <main className="container-wrapper flex flex-1 flex-col py-8">{children}</main>
            <SiteFooter />
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
