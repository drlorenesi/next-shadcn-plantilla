import type { Metadata } from "next"
import { TriangleAlertIcon } from "lucide-react"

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

export const metadata: Metadata = {
  title: "Temas",
  description:
    "Las decisiones de diseño de Plantilla (colores, modo oscuro, tipografía, radio, densidad y gráficas) y cómo cambiarlas.",
}

const toc: TocItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "colores", label: "Cómo funcionan los colores" },
  { id: "cambiar-colores", label: "Cambiar los colores" },
  { id: "colores-propios", label: "Colores propios del proyecto" },
  { id: "modo-oscuro", label: "Modo claro y oscuro" },
  { id: "tipografia", label: "Tipografía" },
  { id: "radio", label: "Bordes redondeados" },
  { id: "densidad", label: "Densidad y tamaños" },
  { id: "graficas", label: "Colores de las gráficas" },
  { id: "app-instalable", label: "La app instalable y la marca" },
  { id: "revisar", label: "Antes de dar por terminado" },
]

/** A live swatch: reads the CSS variable, so it follows the current mode. */
function Swatch({ token, label }: { token: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="size-8 shrink-0 rounded-md ring-1 ring-foreground/15"
        style={{ backgroundColor: `var(--${token})` }}
      />
      <span className="flex min-w-0 flex-col items-start leading-snug">
        <Code>--{token}</Code>
        <span className="text-muted-foreground">{label}</span>
      </span>
    </div>
  )
}

function SwatchGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>
}

const CHART_SLOTS = [
  "Azul",
  "Naranja",
  "Aguamarina",
  "Amarillo",
  "Magenta",
  "Verde",
  "Violeta",
  "Rojo",
]

export default function Page() {
  return (
    <DocsPage
      href="/docs/temas"
      title="Temas"
      description="Las decisiones de diseño de Plantilla y cómo cambiarlas a tu gusto."
      toc={toc}
    >
      <DocsSection id="resumen" title="Resumen">
        <p>
          Plantilla parte de un diseño sobrio y neutral, para que tu marca se
          agregue encima sin pelear con lo que ya hay. Estas son las decisiones,
          y dónde vive cada una:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="Estilo">
            <Code>base-mira</Code> de shadcn/ui, construido sobre Base UI.
            Compacto, pensado para pantallas con muchos datos (
            <Code>components.json</Code>).
          </DescriptionItem>
          <DescriptionItem label="Color base">
            Zinc: grises neutros con un toque frío. El color principal es casi
            negro en modo claro y casi blanco en modo oscuro (
            <Code>app/globals.css</Code>).
          </DescriptionItem>
          <DescriptionItem label="Modo oscuro">
            Sigue al sistema operativo; se cambia con el botón del encabezado o
            la tecla <Code>d</Code> (<Code>components/theme-provider.tsx</Code>
            ).
          </DescriptionItem>
          <DescriptionItem label="Tipografía">
            Inter para el texto y Geist Mono para código y claves (
            <Code>app/layout.tsx</Code>).
          </DescriptionItem>
          <DescriptionItem label="Bordes">
            Radio de <Code>0.625rem</Code> (10 px) en tarjetas y controles (
            <Code>--radius</Code>).
          </DescriptionItem>
          <DescriptionItem label="Íconos">
            <ExternalLink href="https://lucide.dev/">Lucide</ExternalLink>.
          </DescriptionItem>
          <DescriptionItem label="Gráficas">
            Una paleta propia, validada para personas con daltonismo, en modo
            claro y oscuro (<Code>--chart-*</Code>).
          </DescriptionItem>
        </DescriptionList>
      </DocsSection>

      <DocsSection id="colores" title="Cómo funcionan los colores">
        <p>
          Los componentes no usan colores fijos, sino{" "}
          <strong>variables de CSS</strong> definidas en{" "}
          <Code>app/globals.css</Code>: los valores de modo claro en{" "}
          <Code>:root</Code> y los de modo oscuro en <Code>.dark</Code>.
          Tailwind las convierte en clases (<Code>bg-primary</Code>,{" "}
          <Code>text-muted-foreground</Code>…), así que al cambiar una variable
          cambian todos los componentes que la usan, en todo el sitio.
        </p>
        <p>
          Casi todas vienen en pares: <Code>--primary</Code> es un fondo y{" "}
          <Code>--primary-foreground</Code> el texto que va encima. Estas son
          las principales, con el valor del modo que estás viendo (cambia el
          tema con la tecla <Code>d</Code> para comparar):
        </p>
        <SwatchGrid>
          <Swatch token="background" label="Fondo de la página" />
          <Swatch token="foreground" label="Texto principal" />
          <Swatch token="card" label="Tarjetas y paneles" />
          <Swatch token="primary" label="Botones y acciones principales" />
          <Swatch token="secondary" label="Acciones secundarias" />
          <Swatch token="muted" label="Fondos discretos, bandas de tabla" />
          <Swatch token="muted-foreground" label="Texto secundario" />
          <Swatch token="accent" label="Elemento resaltado o con el puntero" />
          <Swatch token="border" label="Bordes y separadores" />
          <Swatch token="ring" label="Anillo de foco del teclado" />
          <Swatch token="destructive" label="Errores y acciones peligrosas" />
          <Swatch token="success" label="Éxito (propia del proyecto)" />
          <Swatch token="header" label="Encabezado (propia del proyecto)" />
        </SwatchGrid>
        <p>
          Los valores están en OKLCH: <Code>oklch(0.21 0.006 285.9)</Code> es
          luminosidad (de 0 a 1), croma (0 es gris; más alto, más intenso) y
          tono (de 0 a 360). Su ventaja es que dos colores con la misma
          luminosidad se ven igual de claros, lo que facilita armar el modo
          oscuro y cuidar el contraste.
        </p>
      </DocsSection>

      <DocsSection id="cambiar-colores" title="Cambiar los colores">
        <DocsSubsection title="A mano (recomendado)">
          <DocsList ordered>
            <li>
              Elige tu paleta. El creador de temas de shadcn,{" "}
              <ExternalLink href="https://ui.shadcn.com/create">
                ui.shadcn.com/create
              </ExternalLink>
              , te da todas las variables listas para copiar.
            </li>
            <li>
              En <Code>app/globals.css</Code>, reemplaza los valores en{" "}
              <Code>:root</Code> y en <Code>.dark</Code>. Cambia siempre los dos
              modos.
            </li>
            <li>
              Conserva las variables propias del proyecto (<Code>--header</Code>
              , <Code>--success</Code> y las de las gráficas): las explican las
              secciones de abajo.
            </li>
            <li>
              Actualiza los colores que se repiten fuera del CSS (lee{" "}
              <DocsLink href="#app-instalable">La app instalable</DocsLink>).
            </li>
          </DocsList>
        </DocsSubsection>

        <DocsSubsection title="Con un preset de shadcn">
          <p>
            Un preset guarda estilo, colores, tipografía y radio en un código.
            Para aplicar solo los colores (y la tipografía) de uno:
          </p>
          <CodeBlock>{`npx shadcn@latest apply <código> --only theme,font`}</CodeBlock>
          <Alert role="note">
            <TriangleAlertIcon />
            <AlertTitle>Úsalo con cuidado</AlertTitle>
            <AlertDescription>
              Guarda tus cambios en git antes. No omitas <Code>--only</Code>:
              sin él, el comando también reescribe los componentes de{" "}
              <Code>components/ui/</Code> y borra sus cambios propios (tamaños,
              textos en español). Después, revisa la diferencia en{" "}
              <Code>app/globals.css</Code> y recupera las variables propias del
              proyecto si las cambió. Su efecto sobre esas variables no está
              comprobado: en noviembre de 2026 el registro de shadcn rechazó el
              código del preset de este proyecto.
            </AlertDescription>
          </Alert>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="colores-propios" title="Colores propios del proyecto">
        <p>
          Además de las paletas de las gráficas, Plantilla agrega estas dos
          variables que shadcn/ui no trae, en <Code>app/globals.css</Code>:
        </p>
        <DocsList>
          <li>
            <Code>--header</Code>: el fondo del encabezado, un tono distinto al
            de la página para que se lea como una franja propia. Cámbialo aquí,
            no en el componente. Su valor se repite en el color del navegador
            del teléfono (lee{" "}
            <DocsLink href="#app-instalable">La app instalable</DocsLink>).
          </li>
          <li>
            <Code>--success</Code>: estados de éxito, como el ícono de un aviso
            correcto (clase <Code>text-success</Code>). Úsala en lugar de verdes
            sueltos. Su versión clara está cerca del contraste mínimo (3:1)
            sobre blanco, así que sirve para íconos, no para texto pequeño.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="modo-oscuro" title="Modo claro y oscuro">
        <p>
          El modo lo maneja{" "}
          <ExternalLink href="https://github.com/pacocoursey/next-themes">
            next-themes
          </ExternalLink>{" "}
          en <Code>components/theme-provider.tsx</Code>: agrega la clase{" "}
          <Code>dark</Code> a la página, empieza con el modo del sistema
          operativo y recuerda la elección de cada persona en su navegador. Un
          pequeño script aplica el modo antes de mostrar la página, para que no
          parpadee.
        </p>
        <DocsList>
          <li>
            <strong>Empezar siempre en claro u oscuro:</strong> cambia{" "}
            <Code>defaultTheme=&quot;system&quot;</Code> por{" "}
            <Code>&quot;light&quot;</Code> o <Code>&quot;dark&quot;</Code>.
          </li>
          <li>
            <strong>Un solo modo:</strong> agrega{" "}
            <Code>forcedTheme=&quot;light&quot;</Code> al proveedor y quita el
            botón del encabezado (<Code>components/mode-toggle.tsx</Code>) y el
            atajo de teclado (<Code>ThemeHotkey</Code>).
          </li>
          <li>
            <strong>Otra tecla:</strong> el atajo <Code>d</Code> está en{" "}
            <Code>ThemeHotkey</Code>. No se activa mientras escribes en un
            campo.
          </li>
        </DocsList>
        <p>
          Si editas el proveedor, conserva <Code>scriptProps</Code>: evita una
          advertencia de React en algunas páginas.
        </p>
      </DocsSection>

      <DocsSection id="tipografia" title="Tipografía">
        <p>
          <strong>Inter</strong> es la fuente del texto, legible en tamaños
          pequeños y con números bien alineados para tablas.{" "}
          <span className="font-mono">Geist Mono</span> se usa para código y
          claves como <Code>LAP-1001</Code>. Los títulos usan la misma fuente
          que el texto.
        </p>
        <p>
          Se cargan con <Code>next/font</Code> en <Code>app/layout.tsx</Code>,
          que las descarga al compilar y las sirve desde tu propio sitio. Para
          cambiar una, importa otra de <Code>next/font/google</Code> y conserva
          el nombre de su variable:
        </p>
        <CodeBlock>{`import { Geist_Mono, Source_Sans_3 } from "next/font/google"

const sans = Source_Sans_3({ subsets: ["latin"], variable: "--font-sans" })`}</CodeBlock>
        <p>
          Usa <Code>sans.variable</Code> donde estaba{" "}
          <Code>inter.variable</Code>. Las clases de Tailwind siguen funcionando
          porque leen <Code>--font-sans</Code> y <Code>--font-mono</Code>. Para
          una fuente distinta en los títulos, cambia <Code>--font-heading</Code>{" "}
          en <Code>app/globals.css</Code>.
        </p>
      </DocsSection>

      <DocsSection id="radio" title="Bordes redondeados">
        <p>
          Todo el redondeo sale de una variable, <Code>--radius: 0.625rem</Code>
          , en <Code>app/globals.css</Code>. Los tamaños más chicos y más
          grandes se calculan a partir de ella, así que basta cambiar ese valor:{" "}
          <Code>0</Code> para esquinas rectas, <Code>1rem</Code> para un aspecto
          más suave.
        </p>
      </DocsSection>

      <DocsSection id="densidad" title="Densidad y tamaños">
        <p>
          Plantilla es <strong>compacta</strong> por defecto: controles de 28 px
          y texto de 12 px, para que una pantalla con muchos campos y datos
          quepa sin desplazarse tanto. Sigue siendo cómoda en el teléfono: 28 px
          supera el tamaño mínimo de toque de WCAG (24 px), y los campos usan
          texto de 16 px en pantallas chicas para que el iPhone no haga zoom.
        </p>
        <p>
          Las páginas con poco contenido, donde importa la primera impresión,
          usan tamaños <strong>cómodos</strong> a propósito:{" "}
          <Code>{`<Card size="lg">`}</Code>, <Code>{`<Input size="lg">`}</Code>{" "}
          y <Code>{`<Button size="xl">`}</Code>. Las páginas de acceso son el
          ejemplo.
        </p>
        <p>
          Para cambiar la densidad de todo el sitio, edita los tamaños en el
          código de cada componente de <Code>components/ui/</Code> (por ejemplo,{" "}
          <Code>h-7</Code> en el tamaño <Code>default</Code> de{" "}
          <Code>button.tsx</Code>), y cambia juntos los botones, campos y
          selectores para que sigan alineados. No lo hagas con clases sueltas en
          cada página.
        </p>
      </DocsSection>

      <DocsSection id="graficas" title="Colores de las gráficas">
        <p>
          Las gráficas usan una paleta propia de ocho colores, con valores
          distintos para el modo claro y el oscuro:
        </p>
        <SwatchGrid>
          {CHART_SLOTS.map((name, index) => (
            <Swatch
              key={name}
              token={`chart-${index + 1}`}
              label={`${index + 1}. ${name}`}
            />
          ))}
          <Swatch
            token="chart-plum"
            label="Ciruela, solo en gráficas de partes"
          />
          <Swatch token="chart-other" label="Gris de “Otros”" />
        </SwatchGrid>
        <DocsList>
          <li>
            <strong>El orden importa.</strong> Está validado para que los
            colores se distingan con los tipos comunes de daltonismo. Toma
            siempre los primeros colores en orden y no los reacomodes. Más de
            ocho categorías se agrupan en &ldquo;Otros&rdquo;, siempre gris.
          </li>
          <li>
            <strong>Gráficas de partes de un todo</strong> (como la dona de
            canales) saltan el verde y el rojo, que se leen como bueno y malo, y
            usan ciruela en su lugar.
          </li>
          <li>
            <strong>El color sigue a la cosa, no a su posición:</strong> un
            canal o una categoría conserva su color aunque cambie el periodo.
          </li>
          <li>
            Tres colores del modo claro tienen poco contraste sobre blanco, así
            que cada gráfica lleva leyenda o etiquetas, y su tabla al lado.
          </li>
        </DocsList>
        <p>
          Una escala de azules (<Code>--chart-seq-1</Code> a{" "}
          <Code>--chart-seq-10</Code>) marca cantidades ordenadas, como el mapa
          de calor:
        </p>
        <div
          aria-hidden
          className="grid h-8 grid-cols-10 overflow-hidden rounded-md ring-1 ring-foreground/15"
        >
          {Array.from({ length: 10 }, (_, index) => (
            <span
              key={index}
              style={{ backgroundColor: `var(--chart-seq-${index + 1})` }}
            />
          ))}
        </div>
        <p>
          Si cambias la paleta, valida la nueva en los dos modos con una
          herramienta que simule daltonismo y mida contraste contra el fondo de
          las tarjetas (<Code>--card</Code>). Las reglas completas están en la
          sección &ldquo;Charts&rdquo; de <Code>AGENTS.md</Code>.
        </p>
      </DocsSection>

      <DocsSection id="app-instalable" title="La app instalable y la marca">
        <p>
          Algunos archivos no entienden variables de CSS ni OKLCH, así que
          repiten colores en hexadecimal. Si cambias los colores, actualízalos
          juntos:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label={<Code>app/layout.tsx</Code>}>
            <Code>viewport.themeColor</Code>: el color de la barra del navegador
            en el teléfono. Debe coincidir con <Code>--header</Code> claro y
            oscuro. Sigue el modo del sistema, no el botón del sitio.
          </DescriptionItem>
          <DescriptionItem label={<Code>app/manifest.ts</Code>}>
            <Code>theme_color</Code> (el <Code>--header</Code> claro) y{" "}
            <Code>background_color</Code> (el <Code>--background</Code> oscuro,
            el fondo de la pantalla de carga de la app instalada).
          </DescriptionItem>
          <DescriptionItem label="Íconos">
            El fondo de los íconos es el mismo <Code>--background</Code> oscuro.
          </DescriptionItem>
        </DescriptionList>
        <p>
          La marca parte de un solo archivo, <Code>public/mark.svg</Code>. Si la
          cambias:
        </p>
        <DocsList ordered>
          <li>
            Copia el nuevo dibujo en <Code>components/logo.tsx</Code>, el logo
            del encabezado. Es una copia dentro del código (no lee el archivo)
            para tomar el color del texto en cada modo.
          </li>
          <li>
            Vuelve a generar los íconos de la app a partir del nuevo archivo.
          </li>
          <li>
            Sube la versión en sus direcciones en <Code>app/manifest.ts</Code> (
            <Code>?v=2</Code>): Android solo actualiza un ícono instalado cuando
            cambia su dirección.
          </li>
        </DocsList>
        <p>
          <Code>AGENTS.md</Code> (sección &ldquo;PWA&rdquo;) detalla cada
          archivo de ícono y cómo se generan.
        </p>
      </DocsSection>

      <DocsSection id="revisar" title="Antes de dar por terminado">
        <DocsList>
          <li>Revisa el sitio en modo claro y oscuro.</li>
          <li>Revisa en un teléfono o a 375 px de ancho.</li>
          <li>
            Comprueba el contraste del texto, sobre todo el secundario (
            <Code>--muted-foreground</Code>) y el de los botones.
          </li>
          <li>
            <DocsLink href="/bloques">Bloques</DocsLink> muestra casi todos los
            componentes en una página: es el lugar más rápido para ver un cambio
            de tema completo, junto con un{" "}
            <DocsLink href="/reportes/ventas-por-canal">reporte</DocsLink> para
            las gráficas.
          </li>
        </DocsList>
      </DocsSection>
    </DocsPage>
  )
}
