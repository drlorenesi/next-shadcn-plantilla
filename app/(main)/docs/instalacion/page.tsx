import type { Metadata } from "next"
import { InfoIcon } from "lucide-react"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { ExternalLink } from "@/components/external-link"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import {
  Code,
  CodeBlock,
  DocsLink,
  DocsList,
  DocsPage,
  DocsSection,
  DocsSubsection,
  type TocItem,
} from "../_components/docs"
import { EnvExampleDownload } from "../_components/env-download"

export const metadata: Metadata = {
  title: "Instalación",
  description:
    "Cómo instalar Plantilla, convertirla en tu sitio web o tu aplicación, prepararla para publicar y mantenerla actualizada.",
}

const toc: TocItem[] = [
  { id: "requisitos", label: "Requisitos" },
  { id: "instalar", label: "Instalar" },
  { id: "comandos", label: "Comandos" },
  { id: "variables", label: "Variables de entorno" },
  { id: "telefono", label: "Probar en un teléfono" },
  { id: "agentes", label: "Trabajar con agentes de IA" },
  { id: "empezar", label: "Empezar un proyecto" },
  { id: "antes-de-publicar", label: "Antes de publicar" },
  { id: "actualizar", label: "Mantenerla actualizada" },
]

export default function Page() {
  return (
    <DocsPage
      href="/docs/instalacion"
      title="Instalación"
      description="Pon el proyecto en marcha y conviértelo en tu sitio o tu aplicación."
      toc={toc}
    >
      <DocsSection id="requisitos" title="Requisitos">
        <DocsList>
          <li>
            <ExternalLink href="https://nodejs.org/">Node.js</ExternalLink> 24 o
            posterior. Lo fija <Code>engines</Code> en <Code>package.json</Code>
            , y npm se niega a instalar con una versión anterior (
            <Code>engine-strict</Code> en <Code>.npmrc</Code>). Si usas nvm o
            fnm, <Code>.nvmrc</Code> selecciona la versión correcta.
          </li>
          <li>
            npm, que viene con Node.js. El proyecto guarda las versiones exactas
            de sus dependencias en <Code>package-lock.json</Code>.
          </li>
          <li>
            Opcional, si trabajas con un agente de IA:{" "}
            <Code>agent-browser</Code> (lee{" "}
            <DocsLink href="#agent-browser">Requisito: agent-browser</DocsLink>
            ).
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="instalar" title="Instalar">
        <p>En la carpeta del proyecto:</p>
        <CodeBlock>{`npm install
npm run dev`}</CodeBlock>
        <p>
          Luego abre <Code>http://localhost:3000</Code>. Los cambios que hagas
          en el código se ven al instante, sin recargar.
        </p>
      </DocsSection>

      <DocsSection id="comandos" title="Comandos">
        <DescriptionList className="text-sm/6">
          <DescriptionItem label={<Code>npm run dev</Code>}>
            Inicia el servidor de desarrollo.
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run build</Code>}>
            Crea la versión de producción.
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run start</Code>}>
            Sirve la versión de producción (ejecuta <Code>build</Code> antes).
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run lint</Code>}>
            Revisa el código con ESLint.
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run typecheck</Code>}>
            Genera los tipos de las rutas (<Code>next typegen</Code>) y revisa
            los tipos con TypeScript.
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run format</Code>}>
            Da formato a los archivos con Prettier.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Con los{" "}
          <DocsLink href="/docs/bases-de-datos">
            módulos de base de datos
          </DocsLink>
          , también:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label={<Code>npm test</Code>}>
            Corre sus pruebas unitarias (Vitest).
          </DescriptionItem>
          <DescriptionItem label={<Code>npm run db:check</Code>}>
            Prueba la conexión con cada base configurada en{" "}
            <Code>.env.local</Code> (ver{" "}
            <DocsLink href="/docs/bases-de-datos#configurar">
              Bases de datos
            </DocsLink>
            ).
          </DescriptionItem>
        </DescriptionList>
        <p>
          Con el <DocsLink href="/docs/correo">envío de correo</DocsLink>,
          también:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label={<Code>npm run email:check</Code>}>
            Inicia sesión en el servidor SMTP de <Code>.env.local</Code> sin
            enviar nada; con <Code>-- --send</Code> envía además un mensaje de
            prueba a <Code>CONTACT_TO</Code>.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Antes de guardar tus cambios en git, ejecuta{" "}
          <Code>npm run typecheck</Code> y <Code>npm run lint</Code>.
        </p>
      </DocsSection>

      <DocsSection id="variables" title="Variables de entorno">
        <p>
          No necesitas ninguna para empezar. El archivo <Code>.env.local</Code>{" "}
          es opcional y git lo ignora, así que ahí van los secretos de tu
          proyecto (claves de servicios, la conexión a la base de datos) cuando
          los tengas. <Code>.env.example</Code> lista todas las variables:
          cópialo con <Code>cp .env.example .env.local</Code> y llena solo las
          que uses. Sin funciones opcionales, la única es{" "}
          <Code>ALLOWED_DEV_ORIGINS</Code>, que se explica a continuación; las
          de cada base de datos están en{" "}
          <DocsLink href="/docs/bases-de-datos#configurar">
            Bases de datos
          </DocsLink>{" "}
          y las del correo en <DocsLink href="/docs/correo">Correo</DocsLink>.
          Si tu proyecto no tiene el archivo, descárgalo:
        </p>
        <EnvExampleDownload />
      </DocsSection>

      <DocsSection id="telefono" title="Probar en un teléfono">
        <p>
          El servidor de desarrollo solo entrega sus scripts a{" "}
          <Code>localhost</Code>. Para abrirlo desde un teléfono conectado a la
          misma red, agrega la dirección de tu computadora en la red local a{" "}
          <Code>.env.local</Code>:
        </p>
        <CodeBlock>ALLOWED_DEV_ORIGINS=192.168.1.20</CodeBlock>
        <p>
          Cambia <Code>192.168.1.20</Code> por la dirección de tu computadora.
          Si falta, la página carga, pero los botones y menús no responden. La
          versión de producción no lo necesita.
        </p>
      </DocsSection>

      <DocsSection id="agentes" title="Trabajar con agentes de IA">
        <p>
          Plantilla está preparada para trabajar con agentes de programación
          como Claude Code o Codex. Dos cosas lo hacen posible:
        </p>
        <DocsList>
          <li>
            <strong>Las notas del proyecto:</strong> <Code>AGENTS.md</Code>, en
            la raíz, reúne las convenciones y las decisiones del proyecto, y el
            agente las lee al empezar. <Code>CLAUDE.md</Code> solo la importa,
            para Claude Code.
          </li>
          <li>
            <strong>Las skills:</strong> guías especializadas que el agente
            carga cuando la tarea las necesita. Están en{" "}
            <Code>.agents/skills/</Code> (Claude Code las encuentra por los
            enlaces de <Code>.claude/skills/</Code>), cada una fijada a una
            versión en <Code>skills-lock.json</Code>.
          </li>
        </DocsList>

        <DocsSubsection id="skills" title="Skills incluidas">
          <DescriptionList className="text-sm/6">
            <DescriptionItem label={<Code>next-dev-loop</Code>}>
              Comprueba cada cambio en la app en marcha, desde dos lados: lo que
              ve Next.js (errores de compilación, rutas, errores del servidor) y
              lo que ve el navegador. Es la que más usa el agente para revisar
              su trabajo.
            </DescriptionItem>
            <DescriptionItem label={<Code>next-performance</Code>}>
              Cuando una ruta o una petición va lenta, busca dónde se pierde el
              tiempo (en el servidor o en el navegador) antes de cambiar nada.
              Para las peticiones usa Request Insights de Next.js, que se activa
              con <Code>experimental.requestInsights</Code>; el agente te
              pregunta antes de activarlo.
            </DescriptionItem>
            <DescriptionItem label={<Code>shadcn</Code>}>
              Agrega, combina y corrige componentes de shadcn/ui con la API de
              Base UI que usa este proyecto.
            </DescriptionItem>
            <DescriptionItem label={<Code>safe-action-*</Code>}>
              Seis skills para las Server Actions con next-safe-action: el
              cliente, los formularios (incluida la carga de archivos), los
              errores de validación, los middleware (por ejemplo, para revisar
              la sesión), los hooks como <Code>useAction</Code> (botones que
              ejecutan una acción, actualizaciones optimistas) y las funciones
              avanzadas (argumentos fijados con <Code>bind</Code>,{" "}
              <Code>notFound()</Code> y <Code>redirect()</Code> dentro de una
              acción).
            </DescriptionItem>
            <DescriptionItem label={<Code>vercel-react-best-practices</Code>}>
              Buenas prácticas de rendimiento en React y Next.js.
            </DescriptionItem>
            <DescriptionItem label={<Code>web-design-guidelines</Code>}>
              Revisa la interfaz contra las Web Interface Guidelines:
              accesibilidad, foco, formularios, textos.
            </DescriptionItem>
          </DescriptionList>
        </DocsSubsection>

        <DocsSubsection id="agent-browser" title="Requisito: agent-browser">
          <p>
            <Code>next-dev-loop</Code> usa{" "}
            <ExternalLink href="https://www.npmjs.com/package/agent-browser">
              agent-browser
            </ExternalLink>
            , una herramienta de línea de comandos que maneja un Chrome real:
            abre páginas, hace clic, llena formularios, sube archivos, lee la
            consola y cambia el tamaño de la ventana para probar en 375 px. No
            es una dependencia del proyecto, así que no está en{" "}
            <Code>package.json</Code>: se instala una vez en tu computadora.
          </p>
          <CodeBlock>{`npm install -g agent-browser
agent-browser install`}</CodeBlock>
          <p>
            El segundo comando descarga el Chrome que usa. La skill necesita la
            versión 0.31.1 o posterior (revísala con{" "}
            <Code>agent-browser --version</Code>) y Next.js 16.3 o posterior con
            Turbopack, que Plantilla ya cumple. Con el servidor de desarrollo en
            marcha, el agente combina el navegador con <Code>/_next/mcp</Code>,
            una dirección que Next.js ofrece solo en desarrollo para consultar
            errores y rutas.
          </p>
        </DocsSubsection>

        <DocsSubsection
          id="instalar-skills"
          title="Restaurar y actualizar las skills"
        >
          <p>
            Las skills vienen en el repositorio. Si faltan después de clonarlo,
            restaura las versiones fijadas:
          </p>
          <CodeBlock>npx skills install</CodeBlock>
          <p>
            Para actualizarlas, usa <Code>npx skills update -p</Code> y revisa
            los archivos que cambian antes de guardarlos: son instrucciones que
            el agente va a seguir.
          </p>
        </DocsSubsection>

        <DocsSubsection
          id="skills-en-otro-proyecto"
          title="Usar estas skills en otro proyecto"
        >
          <p>
            No necesitas Plantilla para usarlas. Desde la carpeta de tu
            proyecto, instala las que quieras desde su repositorio de origen:
          </p>
          <CodeBlock>{`npx skills add vercel/next.js --skill next-dev-loop next-performance
npx skills add shadcn-ui/ui --skill shadcn
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices web-design-guidelines
npx skills add next-safe-action/skills --skill safe-action-client safe-action-forms safe-action-validation-errors safe-action-middleware safe-action-hooks safe-action-advanced
`}</CodeBlock>
          <DocsList>
            <li>
              El comando pregunta para qué agentes instalarlas. Con{" "}
              <Code>-a claude-code</Code> eliges uno sin que pregunte, y con{" "}
              <Code>-y</Code> aceptas el resto de las preguntas.
            </li>
            <li>
              Con <Code>-g</Code> se instalan para tu usuario y quedan
              disponibles en todos tus proyectos.
            </li>
            <li>
              Instalan la versión más reciente, no la que fija{" "}
              <Code>skills-lock.json</Code> en este proyecto.
            </li>
            <li>
              <Code>next-dev-loop</Code> también necesita{" "}
              <DocsLink href="#agent-browser">agent-browser</DocsLink> y Next.js
              16.3 o posterior.
            </li>
          </DocsList>
        </DocsSubsection>

        <DocsSubsection
          id="skills-externas"
          title="Skills que no vienen incluidas"
        >
          <p>
            <Code>AGENTS.md</Code> menciona dos skills que no están en el
            repositorio ni en <Code>skills-lock.json</Code>:{" "}
            <Code>dataviz</Code>, para validar los colores de las gráficas, y{" "}
            <Code>pwa-brand-assets</Code>, para generar los íconos a partir de{" "}
            <Code>public/mark.svg</Code>. Si tu agente no las tiene, esos dos
            pasos necesitan otra herramienta o hacerse a mano.
          </p>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="empezar" title="Empezar un proyecto">
        <p>
          Plantilla trae código base y una tienda de demostración (lee{" "}
          <DocsLink href="/docs#base-y-demostracion">
            Base y demostración
          </DocsLink>
          ). Lo que hagas con la demostración depende del tipo de proyecto.
        </p>

        <DocsSubsection id="proyecto-limpio" title="Un proyecto limpio">
          <p>
            Un proyecto limpio parte de la última versión publicada, sin la
            demostración, la galería ni esta documentación. Conserva la
            estructura, las páginas de acceso, <Code>/contacto</Code>, la ruta
            de salud, los archivos de la app instalable, todos los componentes
            base y las skills, más las <strong>funciones opcionales</strong> que
            elijas; hoy, los{" "}
            <DocsLink href="/docs/bases-de-datos">
              módulos de base de datos
            </DocsLink>{" "}
            y el <DocsLink href="/docs/correo">envío de correo</DocsLink>. Su
            página de inicio, su README y su <Code>AGENTS.md</Code> apuntan al
            repositorio y a este sitio para ver las pantallas de referencia.
          </p>
          <p>
            <strong>La forma recomendada es con un agente</strong> y la skill{" "}
            <Code>crear-nueva-app</Code>. Como trabaja antes de que exista el
            proyecto, se instala una vez para tu usuario, no en un proyecto:
          </p>
          <CodeBlock>
            {`npx skills add drlorenesi/next-shadcn-plantilla --skill crear-nueva-app -g -a claude-code`}
          </CodeBlock>
          <p>
            Luego abre tu agente en la carpeta donde guardas tus proyectos y
            pídele, por ejemplo, &ldquo;crea una app nueva con Plantilla&rdquo;
            (en Claude Code también puedes escribir{" "}
            <Code>/crear-nueva-app</Code>). La skill:
          </p>
          <DocsList ordered>
            <li>
              te pregunta la carpeta, el nombre del sitio y su descripción;
            </li>
            <li>
              busca la última versión publicada (nunca <Code>main</Code>) y la
              descarga;
            </li>
            <li>
              lee del script las funciones opcionales de esa versión y te
              pregunta por cada una, sin elegir por ti;
            </li>
            <li>
              corre el script, y luego <Code>typecheck</Code>, <Code>lint</Code>
              , <Code>build</Code> y las pruebas si las hay;
            </li>
            <li>
              te deja los cambios sin guardar en git para que los revises, con
              el primer paso de cada función que elegiste.
            </li>
          </DocsList>

          <p>
            <strong>Sin agente</strong>, haz lo mismo a mano. Cambia{" "}
            <Code>&lt;versión&gt;</Code> por la{" "}
            <ExternalLink href="https://github.com/drlorenesi/next-shadcn-plantilla/releases/latest">
              última versión publicada
            </ExternalLink>{" "}
            (con la forma <Code>vX.Y.Z</Code>):
          </p>
          <CodeBlock>
            {`npx create-next-app@latest mi-proyecto --example https://github.com/drlorenesi/next-shadcn-plantilla/tree/<versión>
cd mi-proyecto
node scripts/make-plain.mjs --name "Mi proyecto" --description "Lo que hace."`}
          </CodeBlock>
          <p>
            El script solo corre en una copia nueva, no en la plantilla misma, y
            se borra a sí mismo al terminar. Borra también <Code>LICENSE</Code>,
            salvo que pases <Code>--keep-license</Code>. Te pregunta por cada
            función opcional; para no esperar la pregunta, indícalas con su
            parámetro (<Code>--db mssql</Code>, <Code>--email none</Code>), y{" "}
            <Code>--list-features</Code> muestra todas las opciones. Fuera de
            una terminal los parámetros son obligatorios. Lo que no elijas se
            borra: sus archivos, sus paquetes, sus comandos y su parte de{" "}
            <Code>.env.example</Code>.
          </p>
          <p>
            En GitHub, el botón <strong>Use this template</strong> también crea
            una copia, pero de <Code>main</Code> tal como está en ese momento
            (con cambios que quizá aún no se publicaron) y con la demostración
            incluida. Sirve para probar la plantilla completa; para un proyecto
            real, parte de una versión publicada, como arriba.
          </p>
        </DocsSubsection>

        <DocsSubsection id="sitio-web" title="Para un sitio web">
          <DocsList ordered>
            <li>
              Borra la demostración: <Code>app/(main)/reportes/</Code>,{" "}
              <Code>app/(main)/catalogos/</Code>, <Code>data/</Code>,{" "}
              <Code>lib/reports/</Code>, <Code>lib/pricing.ts</Code>,{" "}
              <Code>lib/catalog.ts</Code>, y en <Code>components/</Code>:{" "}
              <Code>report-page.tsx</Code>, <Code>report-filters.tsx</Code>,{" "}
              <Code>report-summary.tsx</Code>, <Code>report-skeleton.tsx</Code>,{" "}
              <Code>report-chart/</Code>, <Code>year-nav.tsx</Code> y{" "}
              <Code>product-combobox.tsx</Code>.
            </li>
            <li>
              En Bloques, borra el ejemplo &ldquo;Selección en un
              formulario&rdquo; (<Code>order-form.tsx</Code>,{" "}
              <Code>submitDemoOrder</Code> en <Code>actions.ts</Code>,{" "}
              <Code>orderSchema</Code> en <Code>schema.ts</Code> y{" "}
              <Code>OrderDemo</Code> en <Code>page.tsx</Code>), porque lee el
              catálogo de demostración. Quita también el enlace &ldquo;Registro
              que no existe&rdquo; de <Code>ERROR_PAGES</Code> en{" "}
              <Code>page.tsx</Code>, que apunta a un producto del catálogo. O
              borra toda la galería cuando ya no la necesites.
            </li>
            <li>
              Quita &ldquo;Reportes&rdquo; y &ldquo;Catálogos&rdquo; de{" "}
              <Code>lib/nav.ts</Code>.
            </li>
            <li>
              Estas piezas son para aplicaciones y un sitio web rara vez las
              usa; quita las que no necesites: tablas de datos (
              <Code>components/data-table/</Code>, <Code>lib/csv.ts</Code>,{" "}
              <Code>@tanstack/react-table</Code>), gráficas (
              <Code>components/ui/chart.tsx</Code>,{" "}
              <Code>hooks/use-media-query.ts</Code>, <Code>recharts</Code>), el
              campo de fecha (<Code>components/date-field.tsx</Code>,{" "}
              <Code>components/ui/calendar.tsx</Code>,{" "}
              <Code>react-day-picker</Code>). Conserva{" "}
              <Code>components/form-row.tsx</Code>: lo usan Bloques y la página
              de inicio.
            </li>
            <li>
              ¿Sin inicio de sesión? Borra <Code>app/(auth)/</Code>.
            </li>
            <li>
              Borra <Code>/prueba-error</Code> (una ruta para probar la página
              de error) y reescribe la página de inicio (
              <Code>app/(main)/page.tsx</Code>; borra también{" "}
              <Code>app/(main)/_home/</Code>). Si la conservas un tiempo, quita
              al menos las tarjetas de Reportes y Catálogos (
              <Code>DEMO_FEATURES</Code> en <Code>_home/features.tsx</Code>),
              que enlazan a la demostración. Esta documentación, en{" "}
              <Code>app/(main)/docs/</Code>, es la de Plantilla: reemplázala con
              la de tu proyecto o bórrala.
            </li>
            <li>
              Ejecuta <Code>npm run typecheck</Code> y{" "}
              <Code>npm run build</Code>: ahí aparece cualquier archivo que
              todavía importe algo que borraste. Los enlaces no aparecen:
              después de borrar una ruta, busca su dirección (
              <Code>/bloques</Code>, <Code>/prueba-error</Code>,{" "}
              <Code>/docs</Code>…) en <Code>lib/nav.ts</Code>,{" "}
              <Code>app/(main)/_home/</Code> y <Code>ERROR_PAGES</Code> de
              Bloques.
            </li>
          </DocsList>
        </DocsSubsection>

        <DocsSubsection id="aplicacion" title="Para una aplicación">
          <DocsList ordered>
            <li>
              Conserva las pantallas de demostración como referencia mientras
              construyes las tuyas, y borra cada una cuando una pantalla real
              cubra lo que muestra.
            </li>
            <li>
              Reemplaza el contenido de las funciones de <Code>data/</Code> con
              consultas reales (o llamadas a tu API), sin cambiar cómo se llaman
              ni lo que devuelven. Luego borra <Code>data/store.ts</Code>,{" "}
              <Code>data/seed/</Code> y <Code>app/(main)/catalogos/_demo/</Code>{" "}
              (los datos de cada visitante de la demostración y su botón para
              restablecerlos), y quita <Code>{"<DemoNotice />"}</Code> de las
              dos listas de catálogos si las conservas.
            </li>
            <li>
              Agrega el inicio de sesión (
              <ExternalLink href="https://better-auth.com/">
                Better Auth
              </ExternalLink>{" "}
              es la opción sugerida) y una versión protegida del cliente de
              Server Actions en <Code>lib/safe-action.ts</Code> para las
              acciones que requieren sesión. Si proteges rutas en{" "}
              <Code>proxy.ts</Code>, deja públicas <Code>/api/health</Code>,{" "}
              <Code>/manifest.webmanifest</Code>, los íconos y las capturas.
            </li>
          </DocsList>
        </DocsSubsection>

        <DocsSubsection id="en-ambos-casos" title="En ambos casos">
          <DocsList>
            <li>
              Cambia el nombre &ldquo;Plantilla&rdquo; y la descripción en{" "}
              <Code>lib/site.ts</Code> (metadatos, manifiesto, encabezado, menú
              del teléfono, páginas de acceso y pie de página), la marca (
              <Code>public/mark.svg</Code>, y luego vuelve a generar los íconos)
              y los colores. <Code>AGENTS.md</Code> dice qué archivos repiten
              cada valor.
            </li>
            <li>
              Vuelve a tomar las capturas de <Code>public/screenshots/</Code>{" "}
              cuando cambie la página de inicio: se muestran al instalar la app.
            </li>
            <li>Revisa la lista de abajo antes de publicar.</li>
          </DocsList>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="antes-de-publicar" title="Antes de publicar">
        <p>Estas piezas funcionan, pero les falta la conexión real:</p>
        <DocsList>
          <li>
            <strong>Formulario de contacto:</strong>{" "}
            <Code>app/(main)/contacto/actions.ts</Code> valida el mensaje y, con
            el <DocsLink href="/docs/correo">envío de correo</DocsLink>{" "}
            configurado, lo envía; sin él no lo envía y se lo avisa al visitante
            (agrega tu servicio o guárdalo). Un campo trampa descarta lo que
            envían la mayoría de los bots; si aun así llega spam, agrega un
            límite de envíos o un captcha.
          </li>
          <li>
            <strong>Inicio de sesión:</strong> cada formulario de acceso tiene
            un <Code>onSubmit</Code> de prueba que muestra un aviso. Reemplázalo
            con la llamada de tu servicio de autenticación.{" "}
            <Code>/restablecer</Code> necesita además el token del enlace del
            correo, y <Code>/verificar</Code> el correo o la sesión de
            verificación pendiente.
          </li>
          <li>
            <strong>Carga de archivos:</strong> el ejemplo valida los archivos y
            los descarta. Guárdalos en tu almacenamiento (S3, R2, Vercel Blob…)
            con nombres que generes tú, nunca el nombre original. Cada envío
            admite hasta 4.5 MB; los archivos más grandes deben subirse directo
            del navegador a tu almacenamiento.
          </li>
          <li>
            <strong>Imágenes de otros sitios:</strong> el componente de imagen
            solo optimiza archivos propios hasta que autorizas tu servidor de
            imágenes en <Code>images.remotePatterns</Code>, en{" "}
            <Code>next.config.ts</Code>.
          </li>
          <li>
            <strong>Sitio público:</strong> considera agregar{" "}
            <Code>app/sitemap.ts</Code>, <Code>app/robots.ts</Code> y una imagen
            para redes sociales (<Code>app/opengraph-image</Code>).
          </li>
        </DocsList>
        <p>
          Lo que la plantilla deja fuera a propósito, y cómo agregarlo, está en{" "}
          <DocsLink href="/docs/que-no-incluye">Lo que no incluye</DocsLink>.
        </p>
      </DocsSection>

      <DocsSection id="actualizar" title="Mantenerla actualizada">
        <DocsList>
          <li>
            <strong>Next.js:</strong> <Code>npx next upgrade</Code> actualiza
            Next.js, React y la configuración de ESLint juntos, y aplica los
            cambios de código necesarios.{" "}
            <Code>npx next@canary upgrade --agent=latest</Code> deja que un
            agente de programación lo haga y compruebe el resultado. Desde la
            16.4, <Code>next dev</Code> y <Code>next build</Code> también te
            avisan cuando tu versión tiene un problema de seguridad conocido. Si
            la actualización falla con &ldquo;Invalid revision&rdquo;, instala
            la versión a mano, como se explica en <Code>AGENTS.md</Code>.
          </li>
          <li>
            <strong>
              Avisos en <Code>AGENTS.md</Code>:
            </strong>{" "}
            desde la 16.5, <Code>next dev</Code> escribe al inicio de{" "}
            <Code>AGENTS.md</Code> un bloque corto (
            <Code>nextjs-agent-upgrade</Code>) que le dice al agente cómo tratar
            esos avisos. Guárdalo en git junto con tu trabajo; si quitas los
            avisos con <Code>experimental.agentUpgrade: false</Code> en{" "}
            <Code>next.config.ts</Code>, el bloque desaparece solo.
          </li>
          <li>
            <strong>Actualizaciones programadas:</strong>{" "}
            <Code>npx next@canary upgrade --ci</Code> agrega a tu repositorio de
            GitHub un flujo que revisa cada día si hay una versión nueva y, si
            la hay, un agente la instala y abre un pull request para que lo
            revises. Necesita una clave de API del agente, así que Plantilla no
            lo trae configurado.
          </li>
          <li>
            <strong>Otros paquetes:</strong> <Code>npm outdated</Code> los lista
            y <Code>npm update --save</Code> aplica las versiones menores y de
            parche (y guarda en <Code>package.json</Code> las versiones
            probadas). Las versiones mayores, de una en una y después de leer
            sus cambios.
          </li>
          <li>
            <strong>Componentes de shadcn/ui:</strong> npm no los actualiza,
            porque su código vive en <Code>components/ui/</Code>. Compara cada
            uno con <Code>npx shadcn@latest add &lt;nombre&gt; --diff</Code> y
            conserva los cambios propios del proyecto.
          </li>
          <li>
            <strong>Skills de agentes:</strong>{" "}
            <Code>npx skills update -p</Code>. Actualiza también{" "}
            <Code>agent-browser</Code> y su Chrome:{" "}
            <Code>npm install -g agent-browser@latest</Code> y luego{" "}
            <Code>agent-browser install</Code>. Si la instalación global falla
            con <Code>EACCES</Code>, la carpeta global de npm pertenece al
            administrador: usa <Code>sudo</Code> o configura una carpeta tuya
            con <Code>npm config set prefix ~/.npm-global</Code>.
          </li>
        </DocsList>
        {/* A note, not an urgent message: role="note" instead of Alert's
            default role="alert", which screen readers announce at once. */}
        <Alert role="note">
          <InfoIcon />
          <AlertTitle>Con un agente de programación</AlertTitle>
          <AlertDescription>
            Pídele que actualice la app: el procedimiento completo, paso a paso
            y con sus verificaciones, está en la sección &ldquo;Keeping it
            updated&rdquo; de <Code>AGENTS.md</Code>.
          </AlertDescription>
        </Alert>
        <p>
          Después de cada actualización, ejecuta <Code>npm run typecheck</Code>,{" "}
          <Code>npm run lint</Code> y <Code>npm run build</Code>, y revisa{" "}
          <DocsLink href="/bloques">Bloques</DocsLink>, un reporte y un
          formulario.
        </p>
      </DocsSection>
    </DocsPage>
  )
}
