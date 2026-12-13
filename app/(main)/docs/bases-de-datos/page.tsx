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
  { id: "escribir", label: "Escribir y transacciones" },
  { id: "sql-server", label: "Tipos de parámetro en SQL Server" },
  { id: "azure-sql", label: "Azure SQL" },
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
        <DocsSubsection id="cifrado" title="Cifrado (TLS)">
          <DocsList>
            <li>
              <strong>SQL Server</strong> siempre cifra la conexión y verifica
              el certificado del servidor.
            </li>
            <li>
              <strong>MySQL y PostgreSQL</strong> no cifran si no se lo pides:
              es lo que hacen sus controladores. Activa el cifrado con{" "}
              <Code>MYSQL_SSL=true</Code> o <Code>POSTGRES_SSL=true</Code> (o{" "}
              <Code>?sslmode=verify-full</Code> en <Code>DATABASE_URL</Code>
              ). Sin cifrado, el módulo avisa en la consola cada vez que crea el
              pool, salvo con <Code>localhost</Code>. En una red interna sin TLS
              puede ser una decisión válida, pero que sea una decisión.
            </li>
            <li>
              Si el servidor usa un certificado propio, pon su certificado de
              autoridad en <Code>*_SSL_CA</Code>.{" "}
              <Code>*_SSL_INSECURE=true</Code> cifra sin verificar el
              certificado: úsalo solo en desarrollo (el módulo lo advierte).
            </li>
          </DocsList>
        </DocsSubsection>
        <DocsSubsection id="opcionales" title="Variables opcionales">
          <DocsList>
            <li>
              <Code>*_POOL_MAX</Code>: conexiones por instancia de la app (10; 3
              en desarrollo).
            </li>
            <li>
              <Code>*_QUERY_TIMEOUT_MS</Code>: límite de cada consulta (15 s en
              SQL Server, 30 s en MySQL y PostgreSQL). En MySQL limita solo las
              lecturas.
            </li>
            <li>
              <Code>MSSQL_INSTANCE</Code>: una instancia con nombre (
              <Code>SERVIDOR\INSTANCIA</Code>); el servidor va en{" "}
              <Code>MSSQL_HOST</Code> y el puerto lo da SQL Server Browser.{" "}
              <Code>MSSQL_DOMAIN</Code>: inicio de sesión de Windows (NTLM) con
              el dominio del usuario.
            </li>
            <li>
              <Code>DB_SLOW_QUERY_MS</Code>: registra en la consola las
              consultas que tardan más (1000 ms; <Code>0</Code> lo apaga).
              Muestra la duración y el inicio del SQL, nunca los parámetros.
            </li>
          </DocsList>
        </DocsSubsection>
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
          <li>
            Las fechas no dependen de la zona horaria de la máquina. Una columna{" "}
            <Code>DATE</Code> llega como <Code>&quot;2026-11-01&quot;</Code> en
            MySQL y PostgreSQL; en SQL Server llega como <Code>Date</Code>:
            conviértela con <Code>dateOnly()</Code> de{" "}
            <Code>lib/db/db-types.ts</Code>. Una fecha y hora sin zona (
            <Code>DATETIME</Code>, <Code>timestamp</Code>) se lee como hora UTC
            en los tres: muéstrala con <Code>timeZone: &quot;UTC&quot;</Code>.
          </li>
          <li>
            Un parámetro <Code>undefined</Code> es un error, no un{" "}
            <Code>NULL</Code>: así un nombre de campo mal escrito falla en vez
            de devolver cero filas. Pasa <Code>null</Code> cuando quieras{" "}
            <Code>NULL</Code>.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="escribir" title="Escribir y transacciones">
        <p>
          <Code>execute()</Code> corre un <Code>INSERT</Code>,{" "}
          <Code>UPDATE</Code> o <Code>DELETE</Code> y devuelve cuántas filas
          cambió (<Code>affectedRows</Code>): cero significa que el registro ya
          no existe. <Code>transaction()</Code> corre varias instrucciones en
          una sola conexión: confirma si la función termina y deshace todo si
          lanza un error. <Code>dbErrorKind()</Code> traduce el error del motor
          a <Code>&quot;unique&quot;</Code>,{" "}
          <Code>&quot;foreign-key&quot;</Code>, <Code>&quot;timeout&quot;</Code>{" "}
          o <Code>&quot;connection&quot;</Code>, para que <Code>data/</Code>{" "}
          devuelva su propio código sin conocer los números de cada motor.
        </p>
        <CodeBlock>
          {`// data/categories.ts
import { dbErrorKind, execute, transaction } from "@/lib/db/postgres"

export async function renameCategory(code: string, name: string) {
  try {
    const { affectedRows } = await execute(
      "UPDATE categorias SET nombre = $1 WHERE codigo = $2",
      [name, code]
    )
    return affectedRows === 0 ? "missing" : null
  } catch (err) {
    if (dbErrorKind(err) === "unique") return "name"
    throw err
  }
}

export async function moveProducts(from: string, to: string) {
  return transaction(async (tx) => {
    await tx.execute("UPDATE productos SET categoria = $1 WHERE categoria = $2", [to, from])
    await tx.execute("DELETE FROM categorias WHERE codigo = $1", [from])
  })
}`}
        </CodeBlock>
        <DocsList>
          <li>
            Dentro de una transacción, espera cada instrucción antes de la
            siguiente (<Code>await</Code>): comparten una conexión.
          </li>
          <li>
            En SQL Server, cada llamada corre por separado (
            <Code>sp_executesql</Code>): una tabla temporal (<Code>#tabla</Code>
            ) desaparece al terminar la llamada que la creó, aun dentro de una
            transacción. Créala y úsala en la misma instrucción.
          </li>
          <li>
            Para el id de un registro nuevo usa <Code>RETURNING id</Code>{" "}
            (PostgreSQL) u <Code>OUTPUT INSERTED.Id</Code> (SQL Server) con{" "}
            <Code>query()</Code>; en MySQL, <Code>execute()</Code> devuelve{" "}
            <Code>insertId</Code>.
          </li>
          <li>
            <Code>ping()</Code> hace una consulta mínima: sirve para una ruta de
            disponibilidad (readiness), separada de <Code>/api/health</Code>.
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

      <DocsSection id="azure-sql" title="Azure SQL">
        <p>
          El módulo de SQL Server funciona con Azure SQL Database (
          <Code>mi-servidor.database.windows.net</Code>) sin cambios: la
          conexión va cifrada y verifica el certificado, que en Azure es de
          confianza pública, así que nunca necesitas{" "}
          <Code>MSSQL_SSL_INSECURE</Code>. Lo que sí cambia:
        </p>
        <DocsList>
          <li>
            <strong>Firewall.</strong> Azure solo acepta conexiones de las
            direcciones IP que permitas. Agrega la IP pública del servidor donde
            corre la app (y la tuya, para desarrollar) en las reglas de firewall
            del servidor de Azure. Desde fuera de Azure la conexión usa solo el
            puerto 1433.
          </li>
          <li>
            <strong>Pausa automática.</strong> Las bases serverless (incluida la
            oferta gratuita) se pausan tras un tiempo sin uso. La primera
            conexión después falla mientras la base despierta, lo que puede
            tardar hasta un minuto; la app se recupera sola, pero esas primeras
            peticiones fallan. En producción, desactiva la pausa automática o
            usa un nivel aprovisionado.
          </li>
          <li>
            <strong>Errores pasajeros.</strong> Azure mueve las bases entre
            máquinas durante el mantenimiento y responde con errores propios
            (40613, 40197, 40501…). <Code>dbErrorKind()</Code> los devuelve como{" "}
            <Code>&quot;connection&quot;</Code>: muestra un &quot;intenta de
            nuevo en un momento&quot;. El módulo no los reintenta solo, porque
            repetir una escritura que quizá ya se aplicó podría hacerla dos
            veces.
          </li>
          <li>
            <strong>Inicio de sesión.</strong> El módulo usa usuario y
            contraseña de SQL. Azure SQL no acepta inicios de sesión de Windows,
            así que <Code>MSSQL_DOMAIN</Code> no aplica; Microsoft Entra ID
            todavía no está soportado.
          </li>
          <li>
            <strong>Hora.</strong> El reloj de Azure SQL siempre está en UTC:{" "}
            <Code>GETDATE()</Code> devuelve la hora UTC, que es como los módulos
            leen las fechas sin zona horaria.
          </li>
          <li>
            <strong>Límite de sesiones.</strong> Los niveles más pequeños
            permiten pocas decenas de sesiones a la vez. Un pool de 10 por
            instancia cabe, pero tenlo en cuenta si corres varias instancias.
          </li>
        </DocsList>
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
            MySQL y PostgreSQL, ajustable) y el de espera por una conexión
            libre. Un reporte que necesita más debe paginarse o resumirse de
            antemano. En MySQL el límite cubre solo las lecturas: una escritura
            bloqueada espera el <Code>innodb_lock_wait_timeout</Code> del
            servidor (50 s por omisión).
          </li>
          <li>
            Al apagarse el servidor (<Code>SIGTERM</Code>), cierran el pool solo
            cuando lleva medio segundo sin trabajo. <Code>next start</Code>{" "}
            termina primero las peticiones en curso, y una petición que hace dos
            consultas necesita el pool abierto para la segunda.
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
        <DocsSubsection id="lista" title="Lista antes de salir a producción">
          <DocsList ordered>
            <li>
              <Code>npm run db:check</Code> pasa contra el servidor real, desde
              la máquina donde correrá la app.
            </li>
            <li>
              La conexión va cifrada, o hay una razón escrita para que no (la
              consola no muestra el aviso de TLS).
            </li>
            <li>El usuario de la base tiene los permisos justos.</li>
            <li>
              En Azure SQL: la IP del servidor de la app está en el firewall, y
              la pausa automática está desactivada.
            </li>
            <li>
              Con <Code>next dev</Code> abierto, guardar un archivo diez veces
              no sube las sesiones de la app en el servidor por encima de 3.
            </li>
            <li>
              Una prueba de un día: una consulta cada pocos minutos, incluida
              una después de una hora sin uso (algunos firewalls cortan las
              conexiones inactivas), sin errores.
            </li>
          </DocsList>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="pruebas" title="Pruebas y verificación">
        <p>Tres niveles, de lo más rápido a lo más real:</p>
        <DocsList>
          <li>
            <Code>npm test</Code>: pruebas unitarias con Vitest. Reemplazan los
            controladores por simulaciones, así que no necesitan una base:
            comprueban la configuración, el cifrado, los límites, las
            transacciones y la clasificación de errores.
          </li>
          <li>
            <Code>npm run test:db</Code>: las mismas operaciones contra
            servidores reales (<Code>tests/integration/</Code>). Levántalos con{" "}
            <Code>npm run db:up</Code> (Docker; SQL Server necesita Rosetta en
            un Mac con Apple Silicon) y bórralos con{" "}
            <Code>npm run db:down</Code>. Prueban inyección, acentos, fechas en
            varias zonas horarias, límites de tiempo, 50 consultas a la vez,
            sesiones cortadas por el servidor y el apagado ordenado.
          </li>
          <li>
            <Code>node scripts/check-next-db.mjs --docker</Code>: compila una
            copia del proyecto, la arranca con <Code>next start</Code> y prueba
            200 peticiones a la vez, la base caída y recuperada, y un{" "}
            <Code>SIGTERM</Code> a media petición.
          </li>
        </DocsList>
        <p>
          El CI corre los tres en cada cambio. <Code>npm run db:check</Code> es
          aparte: se conecta a las bases de tu <Code>.env.local</Code>.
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
            <Code>scripts/check-*.ts</Code>, sus pruebas en{" "}
            <Code>tests/db/</Code> y <Code>tests/integration/</Code>, y sus
            secciones de <Code>.env.example</Code>,{" "}
            <Code>tests/integration/docker.env</Code> y{" "}
            <Code>docker-compose.db.yml</Code>; instala su paquete y agrega su
            script <Code>db:check-*</Code> en <Code>package.json</Code>. Si es
            el primero, copia también <Code>lib/db/db-types.ts</Code>,{" "}
            <Code>scripts/check-db.ts</Code>,{" "}
            <Code>scripts/_check-utils.ts</Code>,{" "}
            <Code>scripts/check-next-db.mjs</Code>,{" "}
            <Code>tests/db/_helpers.ts</Code>, los archivos de{" "}
            <Code>tests/integration/</Code> que empiezan con <Code>_</Code>,{" "}
            <Code>vitest.config.ts</Code>, los scripts <Code>test*</Code> y{" "}
            <Code>db:*</Code>, y el trabajo <Code>db-integration</Code> del CI.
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
