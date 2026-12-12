import { DownloadIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

import { Code, CodeBlock } from "./docs"

const ENV_EXAMPLE_PATH = "/docs/env-example"
const SITE_URL = "https://next-shadcn-plantilla.vercel.app"

/**
 * The template's .env.example as a download (served by ../env-example/route.ts),
 * plus the same file from the terminal. A plain <a download>, not next/link:
 * it's a file, not a page.
 */
export function EnvExampleDownload() {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <a
          href={ENV_EXAMPLE_PATH}
          download=".env.example"
          className={buttonVariants({ variant: "outline" })}
        >
          <DownloadIcon aria-hidden />
          Descargar .env.example
        </a>
      </div>
      <p>
        Guárdalo en la raíz del proyecto. Si tu navegador le quita el punto
        inicial (queda como <Code>env.example</Code>), cámbiale el nombre. Desde
        la terminal, en la raíz del proyecto:
      </p>
      <CodeBlock>
        {`curl -o .env.example ${SITE_URL}${ENV_EXAMPLE_PATH}`}
      </CodeBlock>
      <p>
        Trae todas las variables: la de desarrollo y las de las tres bases.
        Borra las secciones de las bases que tu proyecto no usa.
      </p>
    </div>
  )
}
