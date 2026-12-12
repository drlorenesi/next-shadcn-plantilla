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
  // feature:db-start
  // Database drivers (lib/db) load from node_modules at runtime instead of
  // being bundled. `pg` is on Next's built-in list; these two aren't.
  serverExternalPackages: [
    // feature:db.mssql-start
    "mssql",
    // feature:db.mssql-end
    // feature:db.mysql-start
    "mysql2",
    // feature:db.mysql-end
  ],
  // feature:db-end
  // next/image only optimizes local files until a project allows its image
  // host, e.g. images: { remotePatterns: [new URL("https://cdn.example.com/products/**")] }.
  // Keep each pattern as narrow as possible (host and path).
  experimental: {
    serverActions: {
      // Room for file uploads up to MAX_UPLOAD_BYTES (lib/uploads.ts) plus
      // multipart overhead. Next's default is 1 MB; 4.5 MB is also Vercel's
      // cap on a function's request body, so going higher only works when
      // self-hosting. Larger files go straight to storage instead.
      bodySizeLimit: "4.5mb",
    },
  },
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
