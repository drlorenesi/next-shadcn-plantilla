import type { Metadata } from "next"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { ExternalLink } from "@/components/external-link"

import {
  Code,
  DocsLink,
  DocsList,
  DocsPage,
  DocsSection,
  DocsSubsection,
  type TocItem,
} from "./_components/docs"

export const metadata: Metadata = {
  title: "Introducción",
  description:
    "Qué es Plantilla, qué incluye y cómo está organizada: un punto de partida con Next.js y shadcn/ui para un sitio web o una aplicación.",
}

const toc: TocItem[] = [
  { id: "que-es", label: "¿Qué es Plantilla?" },
  { id: "que-incluye", label: "Qué incluye" },
  { id: "base-y-demostracion", label: "Base y demostración" },
  { id: "organizacion", label: "Cómo está organizada" },
  { id: "convenciones", label: "Convenciones" },
  { id: "tecnologia", label: "Tecnología" },
]

export default function Page() {
  return (
    <DocsPage
      href="/docs"
      title="Introducción"
      description="Qué es Plantilla, qué incluye y cómo está organizada."
      toc={toc}
    >
      <DocsSection id="que-es" title="¿Qué es Plantilla?">
        <p>
          Plantilla es un punto de partida para construir con Next.js y
          shadcn/ui que sirve tanto para un <strong>sitio web público</strong>{" "}
          como para una <strong>aplicación interna o privada</strong>. Ya trae
          resuelto lo que casi todo proyecto necesita (la estructura de las
          páginas, los formularios, el modo oscuro, la instalación como app)
          para que empieces por lo que hace único a tu proyecto.
        </p>
        <p>
          Sus valores predeterminados son neutrales: no bloquea a los
          buscadores, no oculta páginas ni exige iniciar sesión. Esas decisiones
          le corresponden a cada proyecto.
        </p>
      </DocsSection>

      <DocsSection id="que-incluye" title="Qué incluye">
        <DocsList>
          <li>
            <strong>La estructura del sitio:</strong> encabezado fijo con menús
            desplegables (un panel lateral en el teléfono), selector de tema
            claro u oscuro (tecla <Code>d</Code>), pie de página y páginas de
            error y de &ldquo;no encontrada&rdquo;.
          </li>
          <li>
            <strong>Componentes base</strong> para páginas y pantallas: botones,
            campos, insignias y enlaces externos, diálogos de confirmación, ruta
            de navegación, imágenes, alertas, avatares, diálogos, tooltips,
            pestañas, listas de descripción, estados vacíos y de carga, páginas
            de error, buscador de productos, opciones, interruptores, grupos de
            botones, códigos de un solo uso y carga de archivos. Todos están en{" "}
            <DocsLink href="/bloques">Bloques</DocsLink>, con ejemplos; la{" "}
            <DocsLink href="/">página de inicio</DocsLink> muestra algunos
            juntos, como en una pantalla real.
          </li>
          <li>
            <strong>Formularios</strong> que se validan en el navegador, para
            dar respuesta inmediata, y otra vez en el servidor, porque las
            validaciones del navegador se pueden saltar.{" "}
            <DocsLink href="/contacto">Contacto</DocsLink> es el ejemplo
            completo.
          </li>
          <li>
            <strong>Páginas de acceso:</strong> iniciar sesión, registro,
            recuperar y restablecer la contraseña, y verificar un código. Se
            validan, pero todavía no se conectan a ningún servicio: cada
            proyecto elige el suyo.
          </li>
          <li>
            <strong>App instalable (PWA):</strong> se puede instalar en el
            teléfono o la computadora, con su ícono y sus colores.
          </li>
          <li>
            <strong>Verificación de salud</strong> en <Code>/api/health</Code>,
            para balanceadores de carga y monitores.
          </li>
          <li>
            <strong>Preparada para agentes de IA:</strong> notas del proyecto en{" "}
            <Code>AGENTS.md</Code> y skills que guían y comprueban el trabajo de
            un agente de programación (lee{" "}
            <DocsLink href="/docs/instalacion#agentes">
              Trabajar con agentes de IA
            </DocsLink>
            ).
          </li>
          <li>
            <strong>Pantallas de demostración:</strong> reportes con gráficas y
            tablas, y catálogos que se pueden editar.
          </li>
        </DocsList>
        <p>
          También deja cosas fuera a propósito, como <Code>robots.txt</Code>,
          los metadatos para compartir o la información para IA: en{" "}
          <DocsLink href="/docs/que-no-incluye">Lo que no incluye</DocsLink>{" "}
          verás por qué y cómo agregarlas.
        </p>
      </DocsSection>

      <DocsSection id="base-y-demostracion" title="Base y demostración">
        <p>El código de Plantilla es de dos tipos:</p>
        <DocsList>
          <li>
            <strong>Base:</strong> sirve para cualquier proyecto. Es la
            estructura del sitio, los componentes, los formularios, las páginas
            de acceso, la verificación de salud y la configuración de la PWA.
          </li>
          <li>
            <strong>Demostración:</strong> una tienda ficticia de partes y
            accesorios de computadora en Guatemala, con{" "}
            <DocsLink href="/reportes/ventas-por-canal">reportes</DocsLink> y{" "}
            <DocsLink href="/catalogos/productos">catálogos</DocsLink>. Las
            marcas, los productos y las cifras son inventados. Es una referencia
            de cómo construir pantallas con muchos datos, no algo para publicar.
          </li>
        </DocsList>
        <p>
          En{" "}
          <DocsLink href="/docs/instalacion#empezar">
            Empezar un proyecto
          </DocsLink>{" "}
          verás qué borrar si haces un sitio web y qué reemplazar si haces una
          aplicación.
        </p>
      </DocsSection>

      <DocsSection id="organizacion" title="Cómo está organizada">
        <DescriptionList className="text-sm/6">
          <DescriptionItem label={<Code>app/(main)/</Code>}>
            Las páginas del sitio, con encabezado, menú y pie de página.
          </DescriptionItem>
          <DescriptionItem label={<Code>app/(auth)/</Code>}>
            Las páginas de acceso, en una tarjeta centrada.
          </DescriptionItem>
          <DescriptionItem label={<Code>components/ui/</Code>}>
            Los componentes de shadcn/ui. Algunos tienen cambios propios del
            proyecto (tamaños, textos en español), así que no los vuelvas a
            agregar sin comparar antes.
          </DescriptionItem>
          <DescriptionItem label={<Code>components/</Code>}>
            Los componentes del proyecto: los base, la estructura del sitio y
            las piezas de los reportes de demostración.
          </DescriptionItem>
          <DescriptionItem label={<Code>lib/</Code>}>
            Código compartido: el menú (<Code>nav.ts</Code>), las reglas de los
            formularios (<Code>validation.ts</Code>), el cliente de las Server
            Actions (<Code>safe-action.ts</Code>), el formato de números (
            <Code>format.ts</Code>), las fechas (<Code>dates.ts</Code>) y los
            límites de carga de archivos (<Code>uploads.ts</Code>). En{" "}
            <Code>db/</Code>, los{" "}
            <DocsLink href="/docs/bases-de-datos">
              módulos de base de datos
            </DocsLink>{" "}
            opcionales.
          </DescriptionItem>
          <DescriptionItem label={<Code>hooks/</Code>}>
            Hooks de React.
          </DescriptionItem>
          <DescriptionItem label={<Code>data/</Code>}>
            El acceso a datos: el único código que habla con la base de datos.
            Por ahora sirve datos de prueba.
          </DescriptionItem>
          <DescriptionItem label={<Code>public/</Code>}>
            La marca (<Code>mark.svg</Code>), los íconos y las capturas de la
            app instalable.
          </DescriptionItem>
        </DescriptionList>
        <DocsSubsection id="errores" title="Páginas de error y no encontrada">
          <p>
            Cuando una dirección no existe, un registro no se encuentra o una
            página falla, se muestra una página clara dentro del encabezado y el
            pie, para que se pueda seguir navegando. Puedes probar cada caso en{" "}
            <DocsLink href="/bloques#paginas-de-error">Bloques</DocsLink>.
          </p>
          <DescriptionList className="text-sm/6">
            <DescriptionItem label={<Code>app/not-found.tsx</Code>}>
              Direcciones que no existen: muestra la dirección escrita. Agrega
              el encabezado y el pie por su cuenta, porque Next.js la muestra
              fuera de los grupos de rutas.
            </DescriptionItem>
            <DescriptionItem label={<Code>app/(main)/not-found.tsx</Code>}>
              Cuando una página llama a <Code>notFound()</Code> y no tiene una
              página propia. Responde con estado 404.
            </DescriptionItem>
            <DescriptionItem label={<Code>[codigo]/not-found.tsx</Code>}>
              Las fichas de producto y de categoría tienen la suya: dice qué
              código no existe y lleva a la lista. Cada ruta de registros nueva
              debería tener una.
            </DescriptionItem>
            <DescriptionItem label={<Code>error.tsx</Code>}>
              Uno por grupo de rutas (<Code>app/(main)/</Code> y{" "}
              <Code>app/(auth)/</Code>), para que el error se muestre dentro del
              marco de ese grupo. &ldquo;Reintentar&rdquo; vuelve a cargar solo
              la parte que falló.
            </DescriptionItem>
          </DescriptionList>
          <p>
            Cada página dice qué falta, en lugar de un &ldquo;Página no
            encontrada&rdquo; genérico. Para cambiar su aspecto, edita{" "}
            <Code>components/not-found-view.tsx</Code> y{" "}
            <Code>components/error-view.tsx</Code>: las comparten todos esos
            archivos.
          </p>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="convenciones" title="Convenciones">
        <DocsList>
          <li>
            <strong>Código en inglés, interfaz en español.</strong> Los nombres
            de archivos, funciones y comentarios están en inglés; todo lo que ve
            quien usa el sitio está en español neutro, de tú.
          </li>
          <li>
            <strong>Direcciones en español, sin acentos</strong>, como{" "}
            <Code>/catalogos/productos</Code>. Las excepciones son{" "}
            <Code>/docs</Code>, <Code>/login</Code> y <Code>/api/health</Code>.
          </li>
          <li>
            <strong>Densidad compacta por defecto</strong>, pensada para
            pantallas con muchos campos y datos. Las páginas con poco contenido,
            como las de acceso, usan tamaños más cómodos.
          </li>
          <li>
            <strong>Todo formulario se valida en el servidor.</strong> La
            validación del navegador solo da respuesta inmediata.
          </li>
        </DocsList>
        <p>
          La referencia completa está en <Code>AGENTS.md</Code>, en la raíz del
          proyecto. Está escrita en inglés para agentes de programación con IA,
          pero también es la guía más completa para personas.
        </p>
      </DocsSection>

      <DocsSection id="tecnologia" title="Tecnología">
        <DocsList>
          <li>
            <ExternalLink href="https://nextjs.org/docs">
              Next.js 16
            </ExternalLink>{" "}
            con App Router y Turbopack, y React 19.
          </li>
          <li>
            <ExternalLink href="https://ui.shadcn.com/">shadcn/ui</ExternalLink>{" "}
            con el estilo <Code>base-mira</Code>, construido sobre{" "}
            <ExternalLink href="https://base-ui.com/">Base UI</ExternalLink>, y
            Tailwind CSS 4.
          </li>
          <li>
            Formularios con React Hook Form y Zod, enviados por Server Actions a
            través de next-safe-action.
          </li>
          <li>Gráficas con Recharts y tablas con TanStack Table.</li>
        </DocsList>
      </DocsSection>
    </DocsPage>
  )
}
