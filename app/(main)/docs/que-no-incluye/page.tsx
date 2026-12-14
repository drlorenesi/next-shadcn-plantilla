import type { Metadata } from "next"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { ExternalLink } from "@/components/external-link"

import {
  Code,
  CodeBlock,
  DocsLink,
  DocsList,
  DocsPage,
  DocsSection,
  type TocItem,
} from "../_components/docs"

export const metadata: Metadata = {
  title: "Lo que no incluye",
  description:
    "Lo que Plantilla deja fuera a propósito (robots.txt, metadatos para compartir, información para IA, servicios, legal…), por qué, y cómo agregarlo.",
}

const toc: TocItem[] = [
  { id: "por-que", label: "Por qué deja cosas fuera" },
  { id: "buscadores", label: "Buscadores y redes sociales" },
  { id: "ia", label: "Inteligencia artificial" },
  { id: "seguridad", label: "Seguridad" },
  { id: "servicios", label: "Servicios externos" },
  { id: "legal", label: "Privacidad y legal" },
  { id: "idiomas", label: "Idiomas" },
  { id: "app", label: "Funciones de aplicación" },
  { id: "pendiente", label: "Pendiente en la plantilla" },
]

/** One omission: what happens without it, why it's left out, how to add it. */
function Omission({
  title,
  now,
  why,
  how,
}: {
  title: string
  now: React.ReactNode
  why: React.ReactNode
  how: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">{title}</h3>
      <DescriptionList className="text-sm/6">
        <DescriptionItem label="Hoy">{now}</DescriptionItem>
        <DescriptionItem label="Por qué no viene">{why}</DescriptionItem>
        <DescriptionItem label="Para agregarlo">{how}</DescriptionItem>
      </DescriptionList>
    </div>
  )
}

export default function Page() {
  return (
    <DocsPage
      href="/docs/que-no-incluye"
      title="Lo que no incluye"
      description="Lo que Plantilla deja fuera a propósito, por qué, y cómo agregarlo cuando tu proyecto lo necesite."
      toc={toc}
    >
      <DocsSection id="por-que" title="Por qué deja cosas fuera">
        <p>
          Plantilla sirve tanto para un sitio público como para una aplicación
          interna, y muchas decisiones son opuestas entre esos dos casos: un
          sitio quiere que los buscadores lo encuentren; una app interna, que
          nadie la indexe. Por eso sus valores son neutrales y deja fuera todo
          lo que depende de tu dominio, tu público, tus proveedores o tu país.
        </p>
        <p>
          Que algo falte también es un comportamiento. Para cada punto verás{" "}
          <strong>qué pasa hoy</strong> sin él, <strong>por qué</strong> no
          viene y <strong>cómo agregarlo</strong>. Las guías de Next.js
          mencionadas están en <Code>node_modules/next/dist/docs/</Code>, en la
          versión exacta que tienes instalada.
        </p>
      </DocsSection>

      <DocsSection id="buscadores" title="Buscadores y redes sociales">
        <Omission
          title="robots.txt"
          now={
            <>
              No existe. Sin él, los rastreadores pueden visitar todo el sitio:
              es lo mismo que permitirlo todo.
            </>
          }
          why={
            <>
              Permitir o bloquear es la primera decisión opuesta entre un sitio
              público y una app interna.
            </>
          }
          how={
            <>
              Crea <Code>app/robots.ts</Code> (guía{" "}
              <Code>metadata/robots.md</Code>). Ojo: <Code>robots.txt</Code> es
              una petición, no una protección; lo privado se protege con inicio
              de sesión.
            </>
          }
        />
        <Omission
          title="Sitemap"
          now={<>No existe.</>}
          why={
            <>
              Lista las direcciones públicas de tu sitio con el dominio
              completo, y la plantilla no conoce ninguna de las dos cosas.
            </>
          }
          how={
            <>
              Crea <Code>app/sitemap.ts</Code> (guía{" "}
              <Code>metadata/sitemap.md</Code>) y menciónalo en tu{" "}
              <Code>robots.txt</Code>.
            </>
          }
        />
        <Omission
          title="Metadatos para compartir"
          now={
            <>
              Cada página tiene título y descripción, pero no hay URL base (
              <Code>metadataBase</Code>), ni Open Graph, ni imagen: un enlace
              compartido en redes o mensajería se ve sin vista previa.
            </>
          }
          why={<>Necesitan tu dominio, tu nombre y tu imagen.</>}
          how={
            <>
              En <Code>app/layout.tsx</Code>, agrega{" "}
              <Code>{`metadataBase: new URL("https://tu-dominio.com")`}</Code> y{" "}
              <Code>openGraph</Code> al objeto <Code>metadata</Code>, y crea{" "}
              <Code>app/opengraph-image.png</Code> (o <Code>.tsx</Code> para
              generarla; guía <Code>metadata/opengraph-image.md</Code>).
            </>
          }
        />
        <Omission
          title="Bloquear la indexación (noindex)"
          now={<>Ninguna página pide que no la indexen.</>}
          why={
            <>
              Es lo que haría una app interna, y la plantilla no supone que lo
              sea.
            </>
          }
          how={
            <>
              Agrega <Code>robots: {"{ index: false }"}</Code> al{" "}
              <Code>metadata</Code> del layout que corresponda (todo el sitio o
              solo una sección). Las respuestas 404 ya lo traen: Next.js lo
              agrega solo.
            </>
          }
        />
      </DocsSection>

      <DocsSection id="ia" title="Inteligencia artificial">
        <p>
          Aquí se habla de los modelos y asistentes de IA que visitan o leen tu
          sitio. <Code>AGENTS.md</Code> y las skills son otra cosa: ayudan a los
          agentes que programan en el proyecto (lee{" "}
          <DocsLink href="/docs/instalacion#agentes">
            Trabajar con agentes de IA
          </DocsLink>
          ).
        </p>
        <Omission
          title="llms.txt"
          now={<>No existe.</>}
          why={
            <>
              Es un resumen de tu sitio en Markdown pensado para modelos de
              lenguaje. Es una propuesta (
              <ExternalLink href="https://llmstxt.org/">
                llmstxt.org
              </ExternalLink>
              ), no un estándar, y su contenido es tu sitio.
            </>
          }
          how={
            <>
              Un archivo fijo en <Code>public/llms.txt</Code>, o una ruta que lo
              genere en <Code>app/llms.txt/route.ts</Code>.
            </>
          }
        />
        <Omission
          title="Rastreadores de IA"
          now={
            <>
              Sin <Code>robots.txt</Code>, nada pide a los rastreadores de IA
              que no lean tu sitio.
            </>
          }
          why={
            <>
              Permitir o no que tu contenido se use para entrenar modelos o
              responder en buscadores con IA es decisión del dueño del
              contenido.
            </>
          }
          how={
            <>
              <p>
                Reglas por rastreador en <Code>app/robots.ts</Code>. Cada
                empresa publica el nombre del suyo; por ejemplo, para bloquear
                tres:
              </p>
              <CodeBlock>{`rules: [
  { userAgent: "*", allow: "/" },
  {
    userAgent: ["GPTBot", "ClaudeBot", "Google-Extended"],
    disallow: "/",
  },
]`}</CodeBlock>
              <p>
                Respetarlo depende de cada rastreador. Revisa los nombres
                vigentes en la documentación de cada empresa.
              </p>
            </>
          }
        />
      </DocsSection>

      <DocsSection id="seguridad" title="Seguridad">
        <Omission
          title="Política de seguridad de contenido (CSP) y marcos"
          now={
            <>
              <Code>next.config.ts</Code> solo envía dos encabezados neutrales (
              <Code>X-Content-Type-Options</Code> y <Code>Referrer-Policy</Code>
              ). No hay CSP ni <Code>X-Frame-Options</Code>: otro sitio puede
              mostrar el tuyo dentro de un marco.
            </>
          }
          why={
            <>
              Una CSP depende de cada script y servicio que use el proyecto
              (analítica, pagos, mapas); una incorrecta rompe el sitio. Y si tu
              sitio se puede incrustar en otro es decisión tuya.
            </>
          }
          how={
            <>
              Encabezados en <Code>next.config.ts</Code> o en{" "}
              <Code>proxy.ts</Code> (guía{" "}
              <Code>guides/content-security-policy.md</Code>).
            </>
          }
        />
        <Omission
          title="Inicio de sesión y rutas protegidas"
          now={
            <>
              Las páginas de acceso validan, pero no se conectan a nada, y
              ninguna ruta pide sesión.
            </>
          }
          why={
            <>
              La plantilla no impone servicio de autenticación ni base de datos.
            </>
          }
          how={
            <>
              Lee el paso 3 de{" "}
              <DocsLink href="/docs/instalacion#aplicacion">
                Para una aplicación
              </DocsLink>
              .
            </>
          }
        />
        <Omission
          title="Límite de solicitudes y protección contra spam"
          now={
            <>
              Ningún formulario limita cuántas veces se puede enviar. El de
              contacto trae un campo trampa, oculto para la gente, que descarta
              los mensajes de la mayoría de los bots.
            </>
          }
          why={
            <>
              Depende de dónde publiques (muchos servicios lo ofrecen) y de cada
              formulario.
            </>
          }
          how={
            <>
              En la acción del formulario, o en <Code>proxy.ts</Code> para todo
              el sitio: un tiempo mínimo para llenarlo, un límite de enlaces por
              mensaje, un límite de envíos por visitante (en memoria basta con
              un solo servidor; en Vercel necesita almacenamiento compartido o
              una regla del firewall) y, al final, un captcha como Cloudflare
              Turnstile. El formulario de contacto es el primero que lo
              necesita, sobre todo con el{" "}
              <DocsLink href="/docs/correo">envío de correo</DocsLink>{" "}
              configurado.
            </>
          }
        />
      </DocsSection>

      <DocsSection id="servicios" title="Servicios externos">
        <p>
          Cada uno requiere una cuenta, claves y una decisión de proveedor, así
          que la plantilla deja el lugar listo pero vacío:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="Base de datos">
            El acceso a datos ya está separado en <Code>data/</Code>; hoy sirve
            datos de prueba. Para SQL Server, MySQL o PostgreSQL hay{" "}
            <DocsLink href="/docs/bases-de-datos">
              módulos de conexión opcionales
            </DocsLink>
            ; la plantilla no elige motor ni servidor.
          </DescriptionItem>
          <DescriptionItem label="Correo">
            Para el formulario de contacto y los correos de acceso. Hay un{" "}
            <DocsLink href="/docs/correo">envío por SMTP opcional</DocsLink>,
            que funciona con casi cualquier proveedor; sin él, el formulario
            valida el mensaje y no lo envía.
          </DescriptionItem>
          <DescriptionItem label="Almacenamiento">
            Para los archivos que se suben; el ejemplo los valida y los
            descarta.
          </DescriptionItem>
          <DescriptionItem label="Analítica">
            Ninguna medición de visitas (guía <Code>guides/analytics.md</Code>).
          </DescriptionItem>
          <DescriptionItem label="Monitoreo de errores">
            Los errores solo se registran en la consola (del servidor y del
            navegador); no se envían a ningún servicio. Sentry u OpenTelemetry
            se conectan con <Code>instrumentation.ts</Code> (guías{" "}
            <Code>instrumentation.md</Code> y <Code>open-telemetry.md</Code>).
          </DescriptionItem>
        </DescriptionList>
        <p>
          Los detalles de cada conexión están en{" "}
          <DocsLink href="/docs/instalacion#antes-de-publicar">
            Antes de publicar
          </DocsLink>
          .
        </p>
      </DocsSection>

      <DocsSection id="legal" title="Privacidad y legal">
        <Omission
          title="Aviso de privacidad, términos y aviso de cookies"
          now={
            <>
              No hay páginas legales ni aviso de cookies. La base no crea
              cookies: la preferencia de tema se guarda en el navegador (
              <Code>localStorage</Code>) y no sale de él. Solo la demostración
              crea una, <Code>plantilla-demo</Code>, cuando alguien guarda un
              cambio en los catálogos: guarda esos cambios por 24 horas y no
              rastrea nada, así que es estrictamente necesaria y no requiere
              consentimiento. Se va con la demostración.
            </>
          }
          why={
            <>
              Lo que debes informar depende de tu país, de los datos que recojas
              y de los servicios que agregues.
            </>
          }
          how={
            <>
              Páginas en <Code>app/(main)/</Code> con tu texto (y enlaces en el
              pie de página). Si agregas analítica o publicidad, revisa si
              necesitas pedir consentimiento.
            </>
          }
        />
      </DocsSection>

      <DocsSection id="idiomas" title="Idiomas">
        <Omission
          title="Varios idiomas"
          now={
            <>
              Todo está en español (<Code>{`<html lang="es">`}</Code>), con
              fechas y montos de Guatemala (<Code>es-GT</Code>, quetzales).
            </>
          }
          why={
            <>
              La mayoría de los proyectos usan un solo idioma, y varios idiomas
              cambian la estructura de las rutas.
            </>
          }
          how={
            <>
              Para otro país, cambia <Code>APP_LOCALE</Code> y{" "}
              <Code>APP_CURRENCY</Code> en <Code>lib/format.ts</Code>. Para
              varios idiomas, la guía{" "}
              <Code>guides/internationalization.md</Code>.
            </>
          }
        />
      </DocsSection>

      <DocsSection id="app" title="Funciones de aplicación">
        <Omission
          title="Funcionar sin conexión"
          now={
            <>
              La app se puede instalar, pero necesita internet: no hay service
              worker.
            </>
          }
          why={
            <>
              Qué debe funcionar sin conexión (y con qué datos) es distinto en
              cada proyecto, y un service worker mal hecho sirve versiones
              viejas del sitio.
            </>
          }
          how={
            <>
              Guía <Code>guides/offline-support.md</Code>.
            </>
          }
        />
        <Omission
          title="Invitación a instalar"
          now={
            <>
              El navegador ofrece instalar la app por su cuenta; el sitio no
              muestra ningún aviso propio.
            </>
          }
          why={<>Un aviso que interrumpe no le conviene a todo sitio.</>}
          how={<>Un botón o aviso propio en tu interfaz, si lo quieres.</>}
        />
        <Omission
          title="Pantallas de carga y error globales"
          now={
            <>
              No hay <Code>loading.tsx</Code> ni <Code>global-error.tsx</Code>.
              Los reportes muestran su carga dentro de la página, y cada grupo
              de rutas tiene su página de error.
            </>
          }
          why={
            <>
              Una pantalla de carga para todo el sitio haría que las páginas no
              encontradas respondan &ldquo;200&rdquo; en lugar de
              &ldquo;404&rdquo;.
            </>
          }
          how={
            <>
              <Code>loading.tsx</Code> por sección, solo donde toda la página
              deba esperar. Si agregas <Code>global-error.tsx</Code>, ponle{" "}
              <Code>{`<html lang="es">`}</Code> y textos en español: se muestra
              sin el diseño del sitio.
            </>
          }
        />
        <Omission
          title="Verificación de dependencias"
          now={
            <>
              <Code>/api/health</Code> solo dice que el servidor responde, sin
              consultar la base de datos ni otros servicios.
            </>
          }
          why={
            <>
              Una ruta pública que consulta la base de datos se puede usar para
              sobrecargarla.
            </>
          }
          how={
            <>
              Una ruta aparte, protegida con un encabezado secreto o accesible
              solo desde la red interna.
            </>
          }
        />
      </DocsSection>

      <DocsSection id="pendiente" title="Pendiente en la plantilla">
        <p>
          Esto no se dejó fuera a propósito: falta, y podría llegar en una
          versión futura. Mientras, tu proyecto puede agregarlo:
        </p>
        <DocsList>
          <li>
            <strong>Diseño con barra lateral</strong> para aplicaciones, junto
            al de menú superior.
          </li>
          <li>
            <strong>Más componentes base:</strong> barra de progreso, acordeón,
            paleta de comandos, botón de copiar, entre otros.
          </li>
          <li>
            <strong>Pruebas automáticas e integración continua</strong> (Vitest,
            Playwright, GitHub Actions).
          </li>
          <li>
            <strong>Variables de entorno validadas</strong> al arrancar, para
            que una clave faltante falle de inmediato.
          </li>
          <li>
            <strong>Páginas &ldquo;no encontrada&rdquo; de un registro</strong>{" "}
            (como un producto que no existe): responden 404, pero su contenido
            solo aparece con JavaScript.
          </li>
        </DocsList>
        <p>
          La lista completa está en <Code>TODOS.md</Code> y en la sección
          &ldquo;Open items&rdquo; de <Code>AGENTS.md</Code>.
        </p>
      </DocsSection>
    </DocsPage>
  )
}
