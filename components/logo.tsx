import type { SVGProps } from "react"

/**
 * Logo — the brand mark for use INSIDE the UI (header, footer, empty
 * states, loading screens). Geometry injected from public/mark.svg by
 * the asset generator.
 *
 * Drawn in `currentColor`, so it inherits the surrounding text color and
 * follows your light/dark theme toggle:
 *
 *   <Logo className="text-foreground" />
 *   <Logo style={{ color: "var(--foreground)" }} />
 *
 * It must stay INLINED (as this component is). As <img src="…"> it cannot
 * inherit the page color and falls back to black.
 *
 * Single stroked path: #core and #base are intentionally absent from
 * this mark (the three bars carry the whole concept).
 *
 * Sizing: `size={28}` sets width/height; a className (e.g. "h-7 w-7") wins
 * over `size` if both are given.
 */
export function Logo({
  size = 32,
  ...props
}: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      role="img"
      aria-label="Gráfica de barras"
      {...props}
    >
      <path
        d="M140.22 286.87 V387.21 M256 124.79 V387.21 M371.78 201.97 V387.21"
        stroke="currentColor"
        strokeWidth="48"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
