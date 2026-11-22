import { cn } from "cn"
import { Loader2Icon } from "lucide-react"

// Local change to the shadcn source: Spanish aria-label (the UI is in
// Spanish). Next to visible text that already says what's happening (e.g. a
// button reading "Enviando…"), pass aria-hidden so it isn't announced twice.
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label="Cargando"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
