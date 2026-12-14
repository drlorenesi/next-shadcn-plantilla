import type { Metadata } from "next"
import { TriangleAlertIcon } from "lucide-react"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import {
  Code,
  CodeBlock,
  DocsLink,
  DocsList,
  DocsPage,
  DocsSection,
  type TocItem,
} from "../_components/docs"
import { EnvExampleDownload } from "../_components/env-download"

export const metadata: Metadata = {
  title: "Correo",
  description:
    "El envío de correo opcional de Plantilla (SMTP con Nodemailer): cómo elegirlo, configurarlo, comprobarlo y usarlo desde una acción.",
}

const toc: TocItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "elegir", label: "Elegir al crear el proyecto" },
  { id: "configurar", label: "Configurar el envío" },
  { id: "contacto", label: "El formulario de contacto" },
  { id: "enviar", label: "Enviar otros correos" },
  { id: "publicar", label: "Antes de publicar" },
  { id: "despues", label: "Agregarlo o quitarlo después" },
]

export default function Page() {
  return (
    <DocsPage
      href="/docs/correo"
      title="Correo"
      description="Envío de correo por SMTP, opcional: el formulario de contacto entrega sus mensajes y los correos de acceso quedan listos."
      toc={toc}
    >
      <DocsSection id="resumen" title="Resumen">
        <p>
          Plantilla no impone un proveedor de correo. Si un proyecto lo elige,
          trae <Code>lib/email/</Code>, que envía por SMTP con{" "}
          <Code>nodemailer</Code>. SMTP funciona con casi cualquier proveedor
          (el correo de tu dominio, Google Workspace, Microsoft 365, Amazon SES,
          Resend, Brevo…) y con el servidor de correo de una empresa.
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="email.ts">
            La conexión: valida las variables, crea el transporte una sola vez y
            exporta <Code>sendEmail()</Code>, <Code>emailConfigured()</Code>,{" "}
            <Code>emailSetupIssues()</Code> (qué variables faltan) y{" "}
            <Code>contactRecipients()</Code>.
          </DescriptionItem>
          <DescriptionItem label="templates.ts">
            Los mensajes, en español: el de contacto y, para cuando haya
            autenticación, el de verificar el correo y el de restablecer la
            contraseña. Cada uno trae asunto, texto plano y HTML.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Con esta función, <DocsLink href="/contacto">Contacto</DocsLink>{" "}
          entrega cada mensaje en tu correo, con la dirección del visitante como
          destino de las respuestas.
        </p>
      </DocsSection>

      <DocsSection id="elegir" title="Elegir al crear el proyecto">
        <p>
          El script que crea un proyecto limpio pregunta si lo quieres. También
          puedes indicarlo con <Code>--email</Code>:
        </p>
        <CodeBlock>
          {`node scripts/make-plain.mjs --name "Mi proyecto" --db none --email smtp
node scripts/make-plain.mjs --name "Mi sitio" --db none --email none`}
        </CodeBlock>
        <p>
          Con <Code>--email none</Code> se borran <Code>lib/email/</Code>, su
          verificación, el paquete <Code>nodemailer</Code> y sus variables, y la
          acción de contacto queda como antes: valida el mensaje y no lo envía.
        </p>
      </DocsSection>

      <DocsSection id="configurar" title="Configurar el envío">
        <DocsList ordered>
          <li>
            Copia el archivo de ejemplo si aún no lo hiciste:{" "}
            <Code>cp .env.example .env.local</Code>.
          </li>
          <li>Llena la sección de correo con los datos de tu proveedor.</li>
          <li>
            Comprueba la conexión con <Code>npm run email:check</Code>: se
            conecta e inicia sesión sin enviar nada. Con{" "}
            <Code>npm run email:check -- --send</Code> envía además un mensaje
            de prueba a <Code>CONTACT_TO</Code>; si no llega, revisa la carpeta
            de spam.
          </li>
          <li>
            En el servicio donde publiques, define las mismas variables en su
            configuración.
          </li>
        </DocsList>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="SMTP_HOST">
            El servidor (<Code>smtp.tu-proveedor.com</Code>). Vacío, el envío
            queda apagado.
          </DescriptionItem>
          <DescriptionItem label="SMTP_PORT">
            <Code>587</Code> (el valor por omisión, con STARTTLS) o{" "}
            <Code>465</Code> (cifrado desde el inicio). El cifrado se elige solo
            según el puerto; <Code>SMTP_SECURE</Code> lo fuerza si tu proveedor
            usa otro.
          </DescriptionItem>
          <DescriptionItem label="SMTP_USER y SMTP_PASS">
            El usuario y la contraseña (o la clave de aplicación) de la cuenta.
            Van juntos; déjalos vacíos para un servidor interno que acepta
            correo sin iniciar sesión. Con usuario, la conexión tiene que ir
            cifrada o el envío se detiene, para que la contraseña nunca viaje en
            texto plano.
          </DescriptionItem>
          <DescriptionItem label="SMTP_FROM">
            El remitente, como <Code>{'"Mi App <noreply@midominio.com>"'}</Code>
            . Debe ser una dirección que la cuenta tenga permiso de usar.
          </DescriptionItem>
          <DescriptionItem label="CONTACT_TO">
            A quién llegan los mensajes de contacto. Varias direcciones van
            separadas por comas.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Mientras falte una variable obligatoria (o tenga un formato que no
          sirve), el envío queda apagado. <Code>npm run email:check</Code> y el
          registro del servidor dicen cuál, por su nombre; nunca muestran su
          valor.
        </p>
        <EnvExampleDownload />
      </DocsSection>

      <DocsSection id="contacto" title="El formulario de contacto">
        <p>
          <Code>app/(main)/contacto/actions.ts</Code> valida el mensaje en el
          servidor y lo envía a <Code>CONTACT_TO</Code>:
        </p>
        <DocsList>
          <li>
            El visitante elige un tema (sugerir una función, opinión, reportar
            un problema u otro), que cambia la pista del mensaje y encabeza el
            asunto (&ldquo;Sugerencia de Ana López&rdquo;), así que la bandeja
            se ordena de un vistazo. Los temas están en{" "}
            <Code>CONTACT_TOPICS</Code>, en el <Code>schema.ts</Code> de la
            ruta.
          </li>
          <li>
            El correo trae el tema, el nombre y el correo del visitante, su
            mensaje y un botón para responderle.
          </li>
          <li>
            El remitente es siempre <Code>SMTP_FROM</Code>. La dirección del
            visitante va en <Code>Reply-To</Code>, así que al responder le
            escribes a él. Ponerla como remitente haría que el correo fallara
            las comprobaciones del dominio (SPF y DMARC) y terminara en spam.
          </li>
          <li>
            Lo que escribió el visitante se escapa antes de entrar al HTML, y
            los saltos de línea del asunto se quitan.
          </li>
          <li>
            Si el servidor rechaza el mensaje o no responde (10 segundos para
            conectar), el formulario muestra el aviso de error genérico y el
            detalle queda en el registro del servidor.
          </li>
          <li>
            Si el envío está apagado (falta una variable obligatoria o{" "}
            <Code>CONTACT_TO</Code>), el formulario le avisa al visitante que su
            mensaje no se envió y conserva lo que escribió, para que no lo
            pierda. El registro del servidor dice qué variables faltan.
          </li>
          <li>
            Eso también sirve de interruptor: si empiezan a llegar demasiados
            mensajes inútiles, quita las variables en el servicio donde publicas
            (y vuelve a publicar, si tu servicio lo pide) y el formulario deja
            de enviar, sin cambiar código.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="enviar" title="Enviar otros correos">
        <p>
          Desde una acción del servidor, arma el mensaje con una plantilla de{" "}
          <Code>templates.ts</Code> (o una nueva) y envíalo:
        </p>
        <CodeBlock>
          {`import { sendEmail } from "@/lib/email/email"
import { resetPasswordEmail } from "@/lib/email/templates"

await sendEmail({
  to: user.email,
  ...resetPasswordEmail({ url, name: user.name }),
})`}
        </CodeBlock>
        <DocsList>
          <li>
            Todos los mensajes comparten un marco con los colores de la
            aplicación: el nombre del sitio arriba, una tarjeta blanca y una
            línea al pie que explica por qué llegó el correo. Para uno nuevo,
            arma el cuerpo con las piezas de <Code>templates.ts</Code> (
            <Code>heading</Code>, <Code>paragraph</Code>, <Code>button</Code>,{" "}
            <Code>details</Code>, <Code>quote</Code>) y pásalo a{" "}
            <Code>layout()</Code>.
          </li>
          <li>
            Los programas de correo ignoran las hojas de estilo, las clases y
            buena parte del CSS moderno (Outlook en Windows dibuja con Word),
            así que el diseño usa tablas y estilos en línea. Los correos se
            quedan en modo claro: los programas aplican su propio modo oscuro.
          </li>
          <li>
            Todo dato que venga de un usuario pasa por <Code>escapeHtml()</Code>{" "}
            antes de entrar al HTML de una plantilla nueva.
          </li>
          <li>
            Manda siempre <Code>text</Code> además de <Code>html</Code>: algunos
            programas de correo solo muestran el texto, y los filtros de spam
            desconfían de los mensajes sin él.
          </li>
          <li>
            Con autenticación (Better Auth, por ejemplo), sus funciones de
            enviar la verificación y el restablecimiento llaman a{" "}
            <Code>sendEmail()</Code> con <Code>verificationEmail()</Code> y{" "}
            <Code>resetPasswordEmail()</Code>, pasándoles el enlace y el nombre
            de la persona (para el saludo).
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="publicar" title="Antes de publicar">
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>El formulario de contacto atrae spam</AlertTitle>
          <AlertDescription>
            Un formulario público que envía correo recibe mensajes de bots en
            cuanto un buscador lo encuentra. Trae un campo trampa que la gente
            no ve y los bots llenan: esos mensajes se descartan sin avisarle al
            bot. Si aun así llega spam, agrega un límite de envíos o un captcha
            (ver{" "}
            <DocsLink href="/docs/que-no-incluye#seguridad">
              Lo que no incluye
            </DocsLink>
            ), y mientras tanto quita las variables para apagar el envío.
          </AlertDescription>
        </Alert>
        <DocsList>
          <li>
            Configura SPF, DKIM y DMARC en el DNS del dominio de{" "}
            <Code>SMTP_FROM</Code>, como indique tu proveedor. Sin ellos, los
            mensajes llegan a spam o no llegan.
          </li>
          <li>
            Muchos servicios en la nube bloquean el puerto 25; usa 587 o 465.
          </li>
          <li>
            Cada envío abre su propia conexión, lo que basta para un formulario.
            Para enviar muchos correos seguidos (boletines, avisos masivos), usa
            la API de un proveedor o una cola, no un bucle de{" "}
            <Code>sendEmail()</Code>.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="despues" title="Agregarlo o quitarlo después">
        <p>
          Para agregarlo a un proyecto creado sin él, copia de la plantilla (en
          la misma versión) <Code>lib/email/</Code>,{" "}
          <Code>scripts/check-email.ts</Code>, el script{" "}
          <Code>email:check</Code> de <Code>package.json</Code>, la sección de
          correo de <Code>.env.example</Code> y la acción de{" "}
          <Code>/contacto</Code>; luego <Code>npm install nodemailer</Code>.
          Para quitarlo, haz lo contrario: borra esos archivos, desinstala el
          paquete y deja la acción de contacto sin envío.
        </p>
      </DocsSection>
    </DocsPage>
  )
}
