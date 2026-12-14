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
  DocsSubsection,
  type TocItem,
} from "../_components/docs"

export const metadata: Metadata = {
  title: "Mantener la plantilla",
  description:
    "Cómo se numeran y publican las versiones de Plantilla, qué revisa GitHub en cada cambio y cómo se crea un proyecto limpio a partir de ella.",
}

const REPO = "https://github.com/drlorenesi/next-shadcn-plantilla"

const toc: TocItem[] = [
  { id: "para-quien", label: "Para quién es" },
  { id: "versiones", label: "Versiones" },
  { id: "publicar", label: "Publicar una versión" },
  { id: "github", label: "Lo que revisa GitHub" },
  { id: "sitio", label: "El sitio publicado" },
  { id: "reglas", label: "Reglas del repositorio" },
  { id: "proyecto-limpio", label: "El proyecto limpio" },
  { id: "si-algo-falla", label: "Si algo falla" },
]

export default function Page() {
  return (
    <DocsPage
      href="/docs/mantenimiento"
      title="Mantener la plantilla"
      description="Cómo se numeran y publican sus versiones, y qué se revisa antes de que un proyecto nuevo las use."
      toc={toc}
    >
      <DocsSection id="para-quien" title="Para quién es">
        <p>
          Esta página es para quien mantiene Plantilla, no para quien construye
          un proyecto con ella. Un proyecto nuevo es una copia: los cambios que
          hagas aquí después no le llegan solos. Por eso cada versión publicada
          tiene un número, y cada proyecto sabe de cuál salió.
        </p>
      </DocsSection>

      <DocsSection id="versiones" title="Versiones">
        <p>
          Cada versión es una etiqueta de git (<Code>v1.0.3</Code>) que coincide
          con el campo <Code>version</Code> de <Code>package.json</Code>. El
          número sigue{" "}
          <ExternalLink href="https://semver.org/lang/es/">
            versionado semántico
          </ExternalLink>
          :
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="Parche (1.0.3 → 1.0.4)">
            Correcciones: algo que no funcionaba bien y ahora sí.
          </DescriptionItem>
          <DescriptionItem label="Menor (1.0.4 → 1.1.0)">
            Algo nuevo que no cambia lo que ya existe: un componente base, una
            función, una página de ejemplo.
          </DescriptionItem>
          <DescriptionItem label="Mayor (1.1.0 → 2.0.0)">
            Cambia lo que recibe un proyecto nuevo: archivos que se mueven o
            desaparecen, convenciones distintas, actualizaciones mayores (por
            ejemplo, de Next.js).
          </DescriptionItem>
        </DescriptionList>
        <p>
          El número aparece en el <Code>README.md</Code> y el{" "}
          <Code>AGENTS.md</Code> de cada proyecto limpio (&ldquo;scaffolded from
          … version 1.0.3&rdquo;), así que siempre se puede comparar un proyecto
          con la versión de la que salió. La documentación nunca fija una
          versión: dice <Code>&lt;versión&gt;</Code> y enlaza a la{" "}
          <ExternalLink href={`${REPO}/releases/latest`}>
            última publicada
          </ExternalLink>
          , así que no hay que editarla en cada versión.
        </p>
      </DocsSection>

      <DocsSection id="publicar" title="Publicar una versión">
        <p>
          Con todos los cambios confirmados en <Code>main</Code> (git status
          vacío), es un solo comando:
        </p>
        <CodeBlock>{`npm version patch        # o minor, o major`}</CodeBlock>
        <p>
          <Code>npm version</Code> hace, en orden:
        </p>
        <DocsList ordered>
          <li>
            Revisa que no haya cambios sin confirmar. Si los hay, se detiene.
          </li>
          <li>
            Corre <Code>preversion</Code>:{" "}
            <Code>node scripts/make-plain.mjs --check</Code> (ver{" "}
            <DocsLink href="#proyecto-limpio">El proyecto limpio</DocsLink>). Si
            falla, se detiene sin cambiar nada.
          </li>
          <li>
            Sube el número en <Code>package.json</Code> y{" "}
            <Code>package-lock.json</Code>.
          </li>
          <li>
            Crea un commit (&ldquo;chore: release v1.0.4&rdquo;, el mensaje lo
            fija <Code>.npmrc</Code>) y la etiqueta <Code>v1.0.4</Code>.
          </li>
          <li>
            Corre <Code>postversion</Code>: <Code>git push --follow-tags</Code>,
            que sube el commit y la etiqueta juntos. La etiqueta es la que pone
            en marcha la publicación en GitHub.
          </li>
        </DocsList>
        <p>
          Las notas de cada versión salen de los mensajes de los commits, así
          que conviene escribirlos con el formato de{" "}
          <ExternalLink href="https://www.conventionalcommits.org/es/">
            Conventional Commits
          </ExternalLink>
          : <Code>feat: …</Code> para algo nuevo, <Code>fix: …</Code> para una
          corrección, <Code>docs: …</Code> para documentación y{" "}
          <Code>chore: …</Code> para lo demás.
        </p>
        <p>
          El botón ✨ de Source Control en VS Code sugiere el mensaje siguiendo
          estas reglas: las toma de <Code>.vscode/settings.json</Code>. Revisa
          la sugerencia antes de confirmar; el tipo es lo que más se equivoca.
        </p>
      </DocsSection>

      <DocsSection id="github" title="Lo que revisa GitHub">
        <p>
          Dos flujos de GitHub Actions, en <Code>.github/workflows/</Code>,
          revisan la plantilla, cada uno con un límite de 15 minutos. Se ven en
          la pestaña{" "}
          <ExternalLink href={`${REPO}/actions`}>Actions</ExternalLink> del
          repositorio.
        </p>

        <DocsSubsection title="En cada cambio: ci.yml">
          <p>
            Corre con cada <Code>push</Code> a <Code>main</Code> y en cada pull
            request: revisa los tipos, el código y las pruebas unitarias de la
            plantilla (<Code>npm run typecheck</Code>, <Code>npm run lint</Code>
            , <Code>npm test</Code>) y comprueba que un proyecto limpio sigue
            compilando. Así un problema aparece al subir el cambio, no al
            publicar la versión.
          </p>
          <p>
            Un segundo trabajo, <Code>db-integration</Code>, levanta SQL Server,
            MySQL y PostgreSQL con <Code>docker-compose.db.yml</Code> y prueba
            los módulos de <Code>lib/db</Code> contra ellos (
            <Code>npm run test:db</Code> y{" "}
            <Code>scripts/check-next-db.mjs</Code>). Tarda más (descarga las
            imágenes); release.yml no lo repite.
          </p>
        </DocsSubsection>

        <DocsSubsection title="Al publicar: release.yml">
          <p>Corre cuando llega una etiqueta que empieza con v:</p>
          <DocsList ordered>
            <li>
              Revisa que la etiqueta coincida con la versión de{" "}
              <Code>package.json</Code>.
            </li>
            <li>
              Repite las revisiones del primer trabajo de ci.yml (no las de
              bases de datos).
            </li>
            <li>
              Solo si todo pasa, crea la versión en{" "}
              <ExternalLink href={`${REPO}/releases`}>Releases</ExternalLink>.
              Sus notas listan los commits desde la versión anterior, agrupados
              por tipo (Features, Fixes, Documentation, Other changes), sin los
              commits de versión. Después vienen las notas de GitHub: los pull
              requests incluidos, si hay, y el enlace al historial completo.
            </li>
            <li>
              Mueve la rama <Code>production</Code> al commit de la versión, y
              Vercel publica el sitio (ver{" "}
              <DocsLink href="#sitio">El sitio publicado</DocsLink>).
            </li>
          </DocsList>
          <p>
            Los proyectos nuevos salen de la <strong>última versión</strong> de
            Releases, no de la última etiqueta. Una etiqueta que no pasa las
            revisiones no se publica, así que nunca llega a un proyecto.
          </p>
        </DocsSubsection>

        <DocsSubsection title="Cada semana: dependabot.yml">
          <p>
            Dependabot revisa las acciones que usan los flujos (
            <Code>actions/checkout</Code>, <Code>actions/setup-node</Code>) y
            abre un solo pull request cuando hay versiones nuevas; ci.yml lo
            revisa como cualquier otro. Los paquetes de npm quedan fuera a
            propósito: se actualizan con el procedimiento de{" "}
            <Code>AGENTS.md</Code> (&ldquo;Keeping it updated&rdquo;), que hace
            revisiones que Dependabot no hace.
          </p>
        </DocsSubsection>
      </DocsSection>

      <DocsSection id="sitio" title="El sitio publicado">
        <p>
          El sitio de la plantilla (esta documentación, la galería y la
          demostración) solo cambia al publicar una versión, así siempre
          describe lo que recibe un proyecto nuevo, no algo que sigue en
          desarrollo.
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="Cada push a main">
            Vercel lo compila como <em>preview</em>: una dirección propia para
            revisar el cambio antes de publicarlo. El sitio público no cambia.
          </DescriptionItem>
          <DescriptionItem label="Cada versión">
            release.yml mueve la rama <Code>production</Code> al commit de la
            versión, y Vercel publica esa rama. Es un <Code>push</Code> normal,
            nunca forzado.
          </DescriptionItem>
        </DescriptionList>
        <p>
          Esto depende de un ajuste de Vercel, no de un archivo: la rama de
          producción del proyecto es <Code>production</Code> (Settings →
          Environments → Production → Branch Tracking). Un proyecto creado desde
          la plantilla no lo hereda y publica desde <Code>main</Code> como
          cualquier proyecto de Vercel.
        </p>
        <p>
          No subas cambios a <Code>production</Code> a mano. Para volver a
          publicar la misma versión, usa <em>Redeploy</em> en Vercel.
        </p>
      </DocsSection>

      <DocsSection id="reglas" title="Reglas del repositorio">
        <p>
          Tres conjuntos de reglas (<em>rulesets</em>) protegen el historial.
          Son ajustes de GitHub, no archivos: se ven y se cambian en{" "}
          <ExternalLink href={`${REPO}/settings/rules`}>
            Settings → Rules → Rulesets
          </ExternalLink>
          , y un proyecto creado desde la plantilla no los hereda.
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="main">
            Rama por defecto. <strong>Restrict deletions</strong> y{" "}
            <strong>Block force pushes</strong>: nadie puede borrar{" "}
            <Code>main</Code> ni reescribir su historial, así que el código
            detrás de cada versión no cambia. Sin lista de excepciones.
          </DescriptionItem>
          <DescriptionItem label="version tags">
            Etiquetas <Code>v*</Code>. <strong>Restrict updates</strong>,{" "}
            <strong>Restrict deletions</strong> y{" "}
            <strong>Block force pushes</strong>: una etiqueta no se puede mover
            ni borrar, así que cada versión siempre es el mismo código. Sin
            lista de excepciones.
          </DescriptionItem>
          <DescriptionItem label="production">
            La rama que publica el sitio (ver{" "}
            <DocsLink href="#sitio">El sitio publicado</DocsLink>).{" "}
            <strong>Restrict deletions</strong> y{" "}
            <strong>Block force pushes</strong>: solo avanza, de una versión a
            la siguiente, y nadie puede devolverla a un commit que no es una
            versión. Sin lista de excepciones.
          </DescriptionItem>
        </DescriptionList>
        <p>Lo que se dejó fuera a propósito:</p>
        <DocsList>
          <li>
            <strong>Require status checks to pass</strong> en <Code>main</Code>:
            GitHub corre ci.yml <em>después</em> de un <Code>push</Code>, así
            que un <Code>push</Code> directo nunca tiene revisiones aprobadas y
            se rechaza. Activarla obliga a trabajar con pull requests y también
            bloquea el commit que sube <Code>npm version</Code>. Conviene
            activarla (junto con <strong>Require a pull request</strong> y el
            trabajo <Code>check</Code>) si el repositorio pasa a usar pull
            requests.
          </li>
          <li>
            <strong>Restrict creations</strong> en las etiquetas: bloquearía la
            etiqueta que sube <Code>npm version</Code>.
          </li>
          <li>
            <strong>Restrict updates</strong> y{" "}
            <strong>Restrict creations</strong> en <Code>production</Code>:
            bloquearían el <Code>push</Code> de release.yml, que también crea la
            rama en la primera versión.
          </li>
        </DocsList>
        <p>
          Si alguna vez hace falta una excepción, cambia el estado del conjunto
          a <em>Disabled</em>, haz el cambio y vuelve a ponerlo en{" "}
          <em>Active</em>. No subas etiquetas de prueba que empiecen con v:
          quedan para siempre y ponen en marcha release.yml.
        </p>
      </DocsSection>

      <DocsSection id="proyecto-limpio" title="El proyecto limpio">
        <p>
          <Code>scripts/make-plain.mjs</Code> convierte una copia nueva de la
          plantilla en un proyecto limpio (lee{" "}
          <DocsLink href="/docs/instalacion#proyecto-limpio">
            Un proyecto limpio
          </DocsLink>
          ): conserva la base y borra la demostración, la galería, esta
          documentación, las capturas de instalación y las funciones opcionales
          que el proyecto no eligió.
        </p>
        <p>
          Para no mantener dos copias de cada archivo, lo que solo existe en la
          plantilla está marcado dentro de los archivos reales:
        </p>
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="En código">
            Entre <Code>{"// plain:remove-start"}</Code> y{" "}
            <Code>{"// plain:remove-end"}</Code>: el script borra esas líneas
            (por ejemplo, los menús Docs, Reportes y Catálogos en{" "}
            <Code>lib/nav.ts</Code>).
          </DescriptionItem>
          <DescriptionItem label="En Markdown">
            Lo mismo con <Code>{"<!-- plain:remove-start -->"}</Code> y{" "}
            <Code>{"<!-- plain:remove-end -->"}</Code>. Y un comentario{" "}
            <Code>{"<!-- plain:add … -->"}</Code> guarda el texto que el
            proyecto limpio usa en su lugar: en la plantilla no se ve.
          </DescriptionItem>
          <DescriptionItem label="Archivos completos">
            Los que cambian del todo (la página de inicio y{" "}
            <Code>.github/workflows/ci.yml</Code>) están en{" "}
            <Code>scaffold/plain/</Code> y reemplazan al original.
          </DescriptionItem>
        </DescriptionList>
        <DocsSubsection id="funciones-opcionales" title="Funciones opcionales">
          <p>
            Algunas partes de la base son opcionales: cada proyecto elige si las
            quiere al crearse. Hoy son los{" "}
            <DocsLink href="/docs/bases-de-datos">
              módulos de base de datos
            </DocsLink>{" "}
            y el <DocsLink href="/docs/correo">envío de correo</DocsLink>;
            después puede ser la autenticación. Cada una es una entrada de la
            lista <Code>FEATURES</Code>, al inicio del script, con su parámetro
            (<Code>--db</Code>, <Code>--email</Code>), sus opciones y lo que
            trae cada opción: archivos, paquetes de npm y scripts de{" "}
            <Code>package.json</Code>. Lo que no se elige se borra o se
            desinstala.
          </p>
          <p>
            Lo que vive dentro de archivos compartidos se marca con bloques{" "}
            <Code>{"// feature:db-start"}</Code> …{" "}
            <Code>{"// feature:db-end"}</Code> (también{" "}
            <Code>{"<!-- feature:… -->"}</Code> en Markdown y{" "}
            <Code># feature:…</Code> en <Code>.env.example</Code>). Pueden ir
            uno dentro de otro: <Code>db</Code> se queda si se elige cualquier
            base, y <Code>db.mssql</Code> solo con SQL Server. Para agregar una
            función:
          </p>
          <DocsList ordered>
            <li>
              Agrega su entrada a <Code>FEATURES</Code>: el parámetro, la
              pregunta, las opciones y lo que trae cada una.
            </li>
            <li>
              Marca sus líneas en los archivos compartidos (
              <Code>next.config.ts</Code>, <Code>.env.example</Code>, las notas
              de <Code>AGENTS.md</Code> y el README).
            </li>
            <li>
              Documéntala en <Code>/docs</Code> y corre{" "}
              <Code>node scripts/make-plain.mjs --check</Code>.
            </li>
          </DocsList>
          <p>
            La pregunta, el parámetro, <Code>--list-features</Code> (la lista en
            JSON que lee la skill <Code>crear-nueva-app</Code>) y la revisión la
            toman solos; la skill no necesita cambios.
          </p>
        </DocsSubsection>
        <DocsSubsection id="skill" title="La skill para crear proyectos">
          <p>
            <Code>skills/crear-nueva-app/SKILL.md</Code> vive en la raíz del
            repositorio, fuera de <Code>.agents/skills/</Code>: no es una skill
            de este proyecto, sino una que cada quien instala para su usuario
            (ver{" "}
            <DocsLink href="/docs/instalacion#proyecto-limpio">
              Un proyecto limpio
            </DocsLink>
            ). Usa siempre la última versión publicada, así que un cambio en
            ella llega a quien la tenga instalada cuando la actualice (
            <Code>npx skills update -g</Code>). El proyecto limpio no la recibe.
          </p>
        </DocsSubsection>
        <p>
          El proyecto limpio recibe su propio <Code>ci.yml</Code> (tipos, código
          y compilación en cada cambio, y las pruebas de las bases que eligió) y{" "}
          <Code>dependabot.yml</Code>, pero no el flujo de publicación ni los
          scripts <Code>preversion</Code> y <Code>postversion</Code>: cada
          proyecto decide cómo publica sus versiones.
        </p>
        <p>Al cambiar la plantilla:</p>
        <DocsList>
          <li>
            Si agregas algo que solo es de la plantilla (demostración, galería,
            documentación), márcalo o agrégalo a la lista de borrado del script.
          </li>
          <li>
            El código base no puede importar nada que el script borre: el
            proyecto limpio dejaría de compilar.
          </li>
          <li>
            Para probarlo sin publicar:{" "}
            <Code>node scripts/make-plain.mjs --check</Code>. Copia el
            repositorio a una carpeta temporal, instala, genera los tipos de las
            rutas, lo convierte en proyecto limpio y revisa tipos, código,
            pruebas y compilación. Lo hace dos veces: con todas las funciones
            opcionales y sin ninguna, así un archivo que importa algo de una
            función no elegida aparece en una de las dos. Con{" "}
            <Code>--keep</Code> conserva las copias para que las abras.
          </li>
        </DocsList>
      </DocsSection>

      <DocsSection id="si-algo-falla" title="Si algo falla">
        <DescriptionList className="text-sm/6">
          <DescriptionItem label="ci.yml en rojo">
            El último cambio en <Code>main</Code> rompió algo. Corrígelo antes
            de publicar; el error está en la ejecución, en la pestaña Actions.
          </DescriptionItem>
          <DescriptionItem label="Falla npm version">
            No cambió nada: ni el número, ni el commit, ni la etiqueta. Corrige
            lo que muestra la revisión y vuelve a correrlo.
          </DescriptionItem>
          <DescriptionItem label="Falla release.yml">
            La etiqueta existe pero no hay versión publicada, así que ningún
            proyecto la usa. Corrige, confirma y publica el siguiente parche (
            <Code>npm version patch</Code>). La etiqueta fallida se queda: las{" "}
            <DocsLink href="#reglas">reglas del repositorio</DocsLink> no dejan
            borrarla ni moverla, así el historial queda claro y nadie descarga
            algo que cambió de contenido.
          </DescriptionItem>
          <DescriptionItem label="No se publica el sitio">
            La versión existe en Releases, pero el sitio sigue igual. Si falló
            el trabajo <Code>deploy</Code> de release.yml, vuelve a correrlo
            desde Actions (<em>Re-run failed jobs</em>): repite solo ese paso,
            no la versión. Si pasó, el problema está en Vercel: revisa su
            compilación de la rama <Code>production</Code>.
          </DescriptionItem>
          <DescriptionItem label="Revisar a mano">
            Para repetir en tu computadora lo que hace GitHub, clona el
            repositorio en una carpeta nueva y corre <Code>npm ci</Code>,{" "}
            <Code>npm run typecheck</Code>, <Code>npm run lint</Code> y{" "}
            <Code>node scripts/make-plain.mjs --check</Code>. Una copia nueva no
            tiene los archivos que genera <Code>next dev</Code>, igual que
            GitHub.
          </DescriptionItem>
        </DescriptionList>
      </DocsSection>
    </DocsPage>
  )
}
