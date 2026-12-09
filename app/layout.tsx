import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  // Icons and the manifest link come from app/ file conventions
  // (favicon.ico, icon.svg, apple-icon.png, manifest.ts). Don't add `icons` here.
  appleWebApp: {
    title: siteConfig.name,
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
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable
      )}
    >
      <body>
        {/* The only root layout. Each route group adds its own frame:
            app/(main)/layout.tsx (site shell) and app/(auth)/layout.tsx. */}
        <ThemeProvider>
          {/* One provider for every tooltip: moving between triggers opens
              the next tooltip without waiting for the delay again. */}
          <TooltipProvider>{children}</TooltipProvider>
          {/* Here rather than per group, so a toast survives navigating
              between groups (e.g. a redirect after signing in). 4 s instead
              of Base UI's 5 s default; timers pause on hover, focus, and
              while the window is out of focus. */}
          <Toaster timeout={4000} />
        </ThemeProvider>
      </body>
    </html>
  )
}
