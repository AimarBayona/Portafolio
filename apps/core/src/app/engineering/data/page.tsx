import type { Metadata } from "next";
import { backendSnippets, dataModel, dataTechnologies, dataTradeOffs, documentSnippets, plsqlSnippets, type DataTechnology } from "@portfolio/content";
import { ErDiagram } from "@/components/diagrams/ErDiagram";
import { ScopeNote, TradeOffs } from "@/components/engineering/TradeOffs";
import { Arrow, ButtonLink, EvidenceBadge, Reveal } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter, PageHeader } from "@/components/ui/page-header";
import { Scramble } from "@/components/ui/scramble-text";
import { Tabs } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "Database Engineering",
  description: "Oracle, SQL y PL/SQL, MongoDB, MySQL, Prisma y Mongoose: paquetes, procedimientos, consultas analíticas, planes de ejecución y criterios de diseño de datos.",
  alternates: { canonical: "/engineering/data" },
};

const KINDS: DataTechnology["kind"][] = ["Relacional", "Lenguaje", "Documental", "ORM / ODM"];

/** Técnicas que reúne el paquete ilustrativo y por qué importan en producción. */
const PLSQL_TECHNIQUES = [
  { name: "Paquete: especificación y cuerpo", why: "Contrato estable para los consumidores; la implementación cambia sin invalidarlos." },
  { name: "%TYPE y %ROWTYPE", why: "Los tipos siguen al esquema: un cambio de columna no rompe el código en silencio." },
  { name: "SELECT … FOR UPDATE NOWAIT", why: "Exclusión explícita: dos sesiones nunca procesan el mismo lote." },
  { name: "BULK COLLECT + FORALL", why: "Un cambio de contexto SQL ↔ PL/SQL por lote, no uno por fila." },
  { name: "MERGE", why: "Inserción o actualización en una sentencia, idempotente frente a reintentos." },
  { name: "SAVE EXCEPTIONS", why: "Se recogen todos los errores por fila, no sólo el primero." },
  { name: "PRAGMA AUTONOMOUS_TRANSACTION", why: "El registro de errores sobrevive al ROLLBACK del lote." },
  { name: "EXCEPTION_INIT + RAISE_APPLICATION_ERROR", why: "Errores con nombre dentro y códigos de negocio (-20001) hacia fuera." },
];

export default function DataPage() {
  const plsql = plsqlSnippets.filter((s) => s.language === "plsql");
  const sql = plsqlSnippets.filter((s) => s.language === "sql");
  const javaCall = backendSnippets.find((s) => s.id === "spring-plsql-call");

  return (
    <>
      <div className="container-pf py-10 sm:py-14">
        <PageHeader
          crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { label: "Datos" }]}
          eyebrow="03 · Database Engineering"
          title={
            <>
              Lógica cerca de los datos, <em className="font-display font-normal italic text-primary-ink">criterio para decidir cuándo.</em>
            </>
          }
          intro={<p>Oracle con SQL y PL/SQL en el sector asegurador; MySQL y MongoDB con Prisma y Mongoose en aplicaciones full stack.</p>}
        />
        <div className="mt-10">
          <ScopeNote documented="consultas, lógica y mantenimiento de información en Oracle mediante SQL y PL/SQL, y trabajo con MongoDB (SURA México); integración de bases relacionales y no relacionales mediante Prisma y Mongoose (Fundación Progresar). El CV no detalla procedimientos ni esquemas concretos." />
        </div>

        <div className="mt-14">
          <Chapter id="tecnologias" index="01" title="Tecnologías y uso documentado">
            <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
              {KINDS.map((kind) => (
                <div key={kind} className="bg-surface p-5">
                  <p className="eyebrow">{kind}</p>
                  <ul className="mt-3 grid gap-3">
                    {dataTechnologies
                      .filter((t) => t.kind === kind)
                      .map((t) => (
                        <li key={t.name}>
                          <span className="flex flex-wrap items-center gap-2">
                            <span className={`font-semibold text-foreground ${t.name === "PL/SQL" ? "text-lg" : ""}`}>{t.name}</span>
                            <EvidenceBadge level={t.evidence} />
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">{t.usage}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </Chapter>
        </div>
      </div>

      {/* PL/SQL: banda propia para darle protagonismo. */}
      <section aria-labelledby="plsql-title" className="border-y border-border bg-surface-inverse text-inverse-foreground">
        <div className="container-pf grid gap-10 py-[var(--space-section)] lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[var(--tracking-label)] text-accent-inverse">02 · PL/SQL en profundidad</p>
            <h2 id="plsql-title" className="mt-4 text-3xl font-semibold leading-tight sm:text-[length:var(--text-3xl)]">
              <Scramble trigger="view">
                Un lote, una transacción, <em className="font-display font-normal italic">cero filas perdidas.</em>
              </Scramble>
            </h2>
            <p className="mt-4 leading-relaxed opacity-80">
              Un paquete de sincronización por lotes reúne las técnicas que más pesan en PL/SQL de producción: concurrencia, operaciones por conjuntos,
              errores por fila y contratos estables.
            </p>
          </div>
          <ol className="grid divide-y divide-[color-mix(in_srgb,var(--color-text-inverse)_18%,transparent)] overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--color-text-inverse)_20%,transparent)] lg:col-span-7">
            {PLSQL_TECHNIQUES.map((t, i) => (
              <Reveal as="li" key={t.name} delay={i * 30} className="grid gap-1 px-4 py-3 sm:grid-cols-[1.5rem_15rem_1fr] sm:gap-3">
                <span className="font-mono text-xs text-accent-inverse">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-mono text-sm font-medium">{t.name}</span>
                <span className="text-sm opacity-80">{t.why}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <div className="container-pf grid gap-16 py-14">
        <Chapter id="paquete" index="03" title="Paquete de sincronización">
          <Tabs
            label="Fragmentos PL/SQL"
            items={plsql.map((s) => ({ id: s.id, label: s.id === "plsql-spec" ? "Especificación" : "Cuerpo", content: <CodeBlock snippet={s} /> }))}
          />
        </Chapter>

        <Chapter id="modelo" index="04" title="Modelo de datos">
          <ErDiagram entities={dataModel.entities} relations={dataModel.relations} />
        </Chapter>

        <Chapter id="consultas" index="05" title="Consultas y optimización">
          <div className="grid gap-4">
            {sql.map((s) => (
              <CodeBlock key={s.id} snippet={s} />
            ))}
          </div>
        </Chapter>

        {javaCall ? (
          <Chapter id="integracion" index="06" title="Persistencia ↔ servicios">
            <p className="mb-4 max-w-2xl leading-relaxed text-foreground">
              El servicio no reimplementa el lote: invoca el paquete y traduce su error de negocio (ORA-20001) a un 409 para el frontend. Cada capa conserva
              su responsabilidad.
            </p>
            <CodeBlock snippet={javaCall} />
          </Chapter>
        ) : null}

        <Chapter id="documental" index="07" title="Documentos y ORM">
          <div className="grid gap-4 xl:grid-cols-2">
            {documentSnippets.map((s) => (
              <CodeBlock key={s.id} snippet={s} />
            ))}
          </div>
        </Chapter>

        <Chapter id="criterios" index="08" title="Criterios de diseño">
          <TradeOffs items={dataTradeOffs} />
        </Chapter>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/projects/integracion-cores">
            Proyecto: integración entre cores <Arrow />
          </ButtonLink>
          <ButtonLink href="/engineering/backend" variant="outline">
            ← Backend
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
