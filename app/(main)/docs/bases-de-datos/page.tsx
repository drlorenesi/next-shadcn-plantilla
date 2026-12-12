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
  DocsSubsection,
  type TocItem,
} from "../_components/docs"
import { EnvExampleDownload } from "../_components/env-download"

export const metadata: Metadata = {
  title: "Bases de datos",
  description:
    "Los módulos de conexión opcionales de Plantilla (SQL Server, MySQL y PostgreSQL): cómo elegirlos, configurarlos y usarlos desde data/.",
}

const toc: TocItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "elegir", label: "Elegir al crear el proyecto" },
  { id: "configurar", label: "Configurar la conexión" },
  { id: "consultar", label: "Consultar desde data/" },
  { id: "sql-server", label: "Tipos de parámetro en SQL Server" },
  { id: "por-dentro", label: "Lo que hacen los módulos" },
  { id: "publicar", label: "Antes de publicar" },
  { id: "pruebas", label: "Pruebas y verificación" },
  { id: "despues", label: "Agregar o quitar uno después" },
]

export default function Page() {
  return (
    <DocsPage
      href="/docs/bases-de-datos"
      title="Bases de datos"
      description="Módulos de conexión opcionales para SQL Server, MySQL y PostgreSQL, listos para usar desde la capa de datos."
      toc={toc}
    >
      <DocsSection id="resumen" title="Resumen">
        <p>
          Plantilla no impone una base de datos: sus pantallas de ejemplo leen
          datos de prueba. Para cuando un proyecto se conecta a una base real,
          trae tres módulos de conexión en <Code>lib/db/</Code>, y cada proyecto
          se queda solo con los que elige:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="SQL Server">
            <Code>lib/db/mssql.ts</Code>, con el paquete <Code>mssql</Code>.
          </DescriptionItem>
          <DescriptionItem label="MySQL">
            <Code>lib/db/mysql.ts</Code>, con <Code>mysql2</Code>.
          </DescriptionItem>
          <DescriptionItem label="PostgreSQL">
            <Code>lib/db/postgres.ts</Code>, con <Code>pg</Code>.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Cada módulo mantiene un grupo de conexiones abierto (un <em>pool</em>
          ), valida sus variables de entorno al arrancar y ofrece dos funciones:{" "}
          <Code>query()</Code>, que devuelve filas tipadas para la capa de
          datos, y <Code>runQuery()</Code>, que devuelve un resultado genérico
          para herramientas (un explorador de tablas, por ejemplo). Vienen con
          una verificación contra la base real (<Code>npm run db:check</Code>) y
          pruebas automáticas.
        </p>
      </DocsSection>

      <DocsSection id="elegir" title="Elegir al crear el proyecto">
        <p>
          El script que crea un proyecto limpio pregunta qué módulos quieres.
          También puedes indicarlo con <Code>--db</Code>, con los nombres
          separados por comas, <Code>all</Code> o <Code>none</Code>:
        </p>
        <CodeBlock>
          {`node scripts/make-plain.mjs --name "Mi proyecto" --db mssql
node scripts/make-plain.mjs --name "Mi sitio" --db none`}
        </CodeBlock>
        <p>
          Sin <Code>--db</Code>, en una terminal, el script muestra las opciones
          y espera tu respuesta. Fuera de una terminal (un agente o un servidor
          de CI) se detiene y pide el parámetro, para que nadie elija por ti. Lo
          que no eliges se borra por completo: el módulo, su verificación, sus
          pruebas, sus paquetes de npm y sus variables en{" "}
          <Code>.env.example</Code>. Si no eliges ninguno, el proyecto queda
          igual que sin esta función.
        </p>
        <p>
          La skill <Code>crear-nueva-app</Code> hace todo el proceso con un
          agente: busca la última versión publicada, pregunta lo mismo y corre
          el script. Los pasos están en{" "}
          <DocsLink href="/docs/instalacion#proyecto-limpio">
            Instalación
          </DocsLink>
          .
        </p>
      </DocsSection>

      <DocsSection id="configurar" title="Configurar la conexión">
        <DocsList ordered>
          <li>
            Copia el archivo de ejemplo: <Code>cp .env.example .env.local</Code>
            . <Code>.env.local</Code> no se sube al repositorio. Si tu proyecto
            no tiene <Code>.env.example</Code> (lo creaste sin módulos de base
            de datos, o antes de que existieran),{" "}
            <DocsLink href="#env-example">descárgalo aquí abajo</DocsLink>.
          </li>
          <li>
            Llena la sección de tu base: <Code>MSSQL_*</Code>,{" "}
            <Code>MYSQL_*</Code> o <Code>DATABASE_URL</Code> para PostgreSQL.
          </li>
          <li>
            Comprueba la conexión con <Code>npm run db:check</Code>. Prueba cada
            base configurada (conexión, zona horaria, límites de tiempo, varias
            consultas a la vez) e ignora las que no lo están.
          </li>
          <li>
            En el servicio donde publiques, define las mismas variables en su
            configuración.
          </li>
        </DocsList>
        <p>
          La conexión siempre va cifrada y verifica el certificado del servidor.
          Si tu servidor usa un certificado propio, pon su certificado de
          autoridad en <Code>*_SSL_CA</Code>. <Code>*_SSL_INSECURE=true</Code>{" "}
          omite la verificación: úsalo solo en desarrollo (el módulo lo advierte
          en la consola).
        </p>
        <DocsSubsection id="env-example" title="Descargar .env.example">
          <EnvExampleDownload />
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="consultar" title="Consultar desde data/">
        <p>
          Las páginas nunca consultan la base directamente: llaman a funciones
          de <Code>data/</Code>, un archivo por tema (
          <Code>data/products.ts</Code>), que son las únicas que importan{" "}
          <Code>lib/db</Code>. Así, cambiar de datos de prueba a una base real
          solo cambia el cuerpo de esas funciones; las páginas no se enteran.
        </p>
        <CodeBlock>
          {`// data/products.ts
import "server-only"
import { connection } from "next/server"
import { query } from "@/lib/db/mssql"

export type Product = { code: string; description: string; unitCost: number }

export async function getProducts(): Promise<Product[]> {
  await connection()
  return query<Product>(
    \`SELECT P.Codigo AS code, P.Descripcion AS description,
            P.Costo AS unitCost
     FROM Productos P
     WHERE P.Estatus = @p0
     ORDER BY P.Codigo\`,
    ["A"]
  )
}`}
        </CodeBlock>
        <DocsList>
          <li>
            <strong>Nunca pegues valores dentro del texto SQL.</strong> Pásalos
            como parámetros: <Code>@p0</Code>, <Code>@p1</Code>… en SQL Server,{" "}
            <Code>?</Code> en MySQL y <Code>$1</Code>, <Code>$2</Code>… en
            PostgreSQL. El esquema de Zod de la acción los valida antes.
          </li>
          <li>
            Usa alias (<Code>AS unitCost</Code>) para que las columnas coincidan
            con el tipo: <Code>T</Code> describe la fila, pero no se comprueba
            al ejecutar.
          </li>
          <li>
            Pide solo las columnas que la pantalla usa, y empieza cada lectura
            con <Code>await connection()</Code>, para que la página no se genere
            al compilar, cuando la base quizá no está disponible.
          </li>
          <li>
            Los tipos que llegan dependen del motor: los <Code>BIGINT</Code> son
            texto en los tres (para no perder precisión); los{" "}
            <Code>DECIMAL</Code> son número en SQL Server y texto en MySQL y
            PostgreSQL.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="sql-server" title="Tipos de parámetro en SQL Server">
        <p>
          Un parámetro sin tipo se envía como <Code>NVARCHAR</Code> cuando es
          texto. Si la columna es <Code>VARCHAR</Code> (lo usual en bases que ya
          tienen años), SQL Server convierte la columna en cada fila para
          compararla, y ya no puede usar su índice: una búsqueda por código se
          vuelve un recorrido de toda la tabla. Para columnas con índice, indica
          el tipo con <Code>param()</Code>:
        </p>
        <CodeBlock>
          {`import sql from "mssql"
import { param, query } from "@/lib/db/mssql"

await query<Product>(
  "SELECT ... FROM Productos WHERE Codigo = @p0",
  [param(sql.VarChar(20), code)]
)`}
        </CodeBlock>
      </DocsSection>

      <DocsSection id="por-dentro" title="Lo que hacen los módulos">
        <DocsList>
          <li>
            Empiezan con <Code>import &quot;server-only&quot;</Code>: si un
            componente del navegador los importa, la compilación falla en vez de
            exponer la conexión.
          </li>
          <li>
            Guardan el pool en <Code>globalThis</Code>, así que las recargas de{" "}
            <Code>next dev</Code> no abren conexiones nuevas cada vez.
          </li>
          <li>
            Limitan el tiempo de cada consulta (15 s en SQL Server, 30 s en
            MySQL y PostgreSQL) y el de espera por una conexión libre. Un
            reporte que necesita más debe paginarse o resumirse de antemano.
          </li>
          <li>
            Se identifican ante el servidor con el nombre del sitio de{" "}
            <Code>lib/site.ts</Code> y el entorno (
            <Code>mi-proyecto-production</Code>), para que quien administra la
            base sepa de quién es cada conexión.
          </li>
          <li>
            <Code>next.config.ts</Code> deja <Code>mssql</Code> y{" "}
            <Code>mysql2</Code> fuera del paquete del servidor (
            <Code>serverExternalPackages</Code>): se cargan desde{" "}
            <Code>node_modules</Code> al ejecutar. <Code>pg</Code> ya está en la
            lista propia de Next.js.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="publicar" title="Antes de publicar">
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>¿Dónde está la base de datos?</AlertTitle>
          <AlertDescription>
            Si el servidor está en la red interna de la empresa, un servicio en
            internet como Vercel no puede alcanzarlo, salvo que lo expongas o
            contrates una conexión privada. En ese caso, publica la app dentro
            de la misma red (un servidor propio o un contenedor).
          </AlertDescription>
        </Alert>
        <DocsList>
          <li>
            Usa un usuario de base de datos con los permisos justos (solo
            lectura, si la app no escribe), nunca uno de administrador.
          </li>
          <li>
            Cada instancia de la app abre hasta 10 conexiones. En servicios que
            levantan muchas instancias, revisa el límite de conexiones del
            servidor.
          </li>
          <li>
            En PostgreSQL usa la dirección directa, no la de un pooler en modo
            transacción (en Neon, sin <Code>-pooler</Code> en el nombre): esos
            poolers descartan los límites de tiempo que fija el módulo.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="pruebas" title="Pruebas y verificación">
        <p>
          <Code>npm test</Code> corre las pruebas de los módulos con Vitest.
          Reemplazan los controladores por simulaciones, así que no necesitan
          una base real: comprueban la configuración, los límites, la reconexión
          tras un error y el formato de los resultados.{" "}
          <Code>npm run db:check</Code> es lo contrario: se conecta a las bases
          de tu <Code>.env.local</Code>.
        </p>
        <p>
          Los scripts de <Code>db:check</Code> corren con Node directamente (sin
          Next.js), con <Code>--conditions=react-server</Code> para que{" "}
          <Code>server-only</Code> no los detenga.
        </p>
      </DocsSection>

      <DocsSection id="despues" title="Agregar o quitar uno después">
        <DocsSubsection title="Agregar">
          <p>
            Copia de la plantilla (de la misma versión) el módulo, su script{" "}
            <Code>scripts/check-*.ts</Code>, su prueba en <Code>tests/db/</Code>{" "}
            y su sección de <Code>.env.example</Code>; instala su paquete y
            agrega su script <Code>db:check-*</Code> en{" "}
            <Code>package.json</Code> y su entrada en{" "}
            <Code>scripts/check-db.ts</Code>. Si es el primero, copia también{" "}
            <Code>lib/db/db-types.ts</Code>, <Code>scripts/check-db.ts</Code>,{" "}
            <Code>scripts/_check-utils.ts</Code>,{" "}
            <Code>tests/db/_helpers.ts</Code> y <Code>vitest.config.ts</Code>.
          </p>
        </DocsSubsection>
        <DocsSubsection title="Quitar">
          <p>
            Borra esos mismos archivos y desinstala el paquete (
            <Code>npm uninstall mssql @types/mssql</Code>); luego corre{" "}
            <Code>npm run typecheck</Code>, que señala cualquier archivo que
            todavía lo importe.
          </p>
        </DocsSubsection>
      </DocsSection>
    </DocsPage>
  )
}
