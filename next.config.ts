import type { NextConfig } from "next"

// `next dev` only serves its own scripts to localhost. To test from a phone or
// another device, list that machine's LAN address in .env.local, e.g.
// ALLOWED_DEV_ORIGINS=192.168.1.20 (comma-separated, no scheme or port).
// Without it the page renders but never becomes interactive.
const allowedDevOrigins = process.env.ALLOWED_DEV_ORIGINS?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

const nextConfig: NextConfig = {
  allowedDevOrigins,
  // Don't advertise the framework (drops `X-Powered-By: Next.js`).
  poweredByHeader: false,
  // Health probes hit every few seconds; keep them out of the request log.
  logging: {
    incomingRequests: { ignore: [/^\/api\/health$/] },
  },
  async headers() {
    return [
      {
        // Neutral hardening only. X-Frame-Options / frame-ancestors is left to
        // each project, since it decides whether the site can be embedded.
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ]
  },
}

export default nextConfig
