// Liveness check for load balancers, container platforms and uptime monitors.
// Keep it shallow: it touches nothing (no database, no external services), so
// hammering it costs nothing, and it reveals nothing beyond "the process
// answers" (no version, commit, hostname or environment). A readiness check
// that pings dependencies belongs on a separate, protected route.
// HEAD is answered automatically from GET.
export function GET() {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } }
  )
}
