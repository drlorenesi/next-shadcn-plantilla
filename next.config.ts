import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Every response, including /, static assets and future file
        // downloads (PDF/CSV), which a <meta name="robots"> can't cover.
        source: "/:path*",
        headers: [
          // Internal app: never index, follow, cache, or preview anything.
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive, nosnippet, noimageindex",
          },
          // Don't reveal internal URLs to external sites via the Referer.
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ]
  },
}

export default nextConfig
