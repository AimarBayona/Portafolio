import type { Metadata } from "next";
import Link from "next/link";
import { backendSnippets, dataModel, dataTechnologies, dataTradeOffs, plsqlSnippets } from "@portfolio/content";
import { ErDiagram } from "@/components/diagrams/ErDiagram";
import { ScopeNote, TradeOffs } from "@/components/engineering/TradeOffs";
import { Arrow, ButtonLink, EvidenceBadge, Reveal } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter, PageHeader } from "@/components/ui/page-header";
import { Scramble } from "@/components/ui/scramble-text";
import { Tabs } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "Oracle · SQL y PL/SQL",
  description: "Oracle Database con SQL y PL/SQL: paquetes, procedimientos, concurrencia, operaciones por lotes, manejo de errores, consultas analíticas y la frontera con los servicios Java.",
  alternates: { canonical: "/engineering/oracle" },
};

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

/** Cómo se reparte la responsabilidad entre la base y el servicio en el caso documentado del Cockpit. */
const BOUNDARY = [
  { layer: "Oracle · PL/SQL", owns: "Reglas transaccionales e intensivas en datos; devuelve cursores (REF CURSOR) y errores de negocio con código." },
  { layer: "Adaptador JPA / JDBC", owns: "Invoca la función con CallableStatement, registra los parámetros de salida y mapea filas a objetos del dominio." },
  { layer: "Caso de uso", owns: "Orquesta, no reimplementa: decide qué función llamar y qué hacer con el resultado." },
  { layer: "Manejador de excepciones", owns: "Traduce el código de negocio a un estado HTTP y a un cuerpo de error estable para el frontend." },
];

export default function OraclePage() {
  const plsql = plsqlSnippets.filter((s) => s.language === "plsql");
  const sql = plsqlSnippets.filter((s) => s.language === "sql");
  const javaCall = backendSnippets.find((s) => s.id === "spring-plsql-call");
  const techs = dataTechnologies.filter((t) => ["Oracle", "PL/SQL", "SQL"].includes(t.name));

  return (
    <>
      <div className="container-pf py-10 sm:py-14">
        <PageHeader
          crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { href: "/engineering/data", label: "Datos" }, { label: "Oracle" }]}
          eyebrow="Datos · Oracle Database"
          title={
            <>
              Lógica cerca de los datos, <em className="font-display font-normal italic text-primary-ink">criterio para decidir cuándo.</em>
            </>
          }
          intro={<p>SQL y PL/SQL sobre Oracle en soluciones del sector asegurador: consultas, lógica de datos y mantenimiento de información, consumidos desde servicios Java.</p>}
        />
        <div className="mt-10">
          <ScopeNote documented="consultas, lógica y mantenimiento de información en Oracle mediante SQL y PL/SQL (SURA México). El CV no detalla procedimientos ni esquemas concretos: los fragmentos de esta página son ilustrativos." />
        </div>

        <div className="mt-14">
          <Chapter id="uso" index="01" title="Uso documentado">
            <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
              {techs.map((t) => (
                <li key={t.name} className="bg-surface p-5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-foreground">{t.name}</span>
                    <EvidenceBadge level={t.evidence} />
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t.usage}</span>
                </li>
              ))}
            </ul>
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

        <Chapter id="frontera" index="06" title="Frontera con el servicio Java">
          <div className="grid gap-6">
            <p className="max-w-3xl leading-relaxed text-foreground">
              En la consola documentada en el <Link href="/cockpit" className="underline decoration-border-strong underline-offset-4">Cockpit</Link>, el
              microservicio Spring Boot no reimplementa la lógica del negocio: invoca funciones PL/SQL y traduce sus errores. Cada capa conserva su
              responsabilidad:
            </p>
            <ol className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
              {BOUNDARY.map((b, i) => (
                <li key={b.layer} className="bg-surface p-5">
                  <p className="font-mono text-xs text-subtle-foreground">{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-1 font-semibold text-foreground">{b.layer}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.owns}</p>
                </li>
              ))}
            </ol>
            {javaCall ? <CodeBlock snippet={javaCall} /> : null}
          </div>
        </Chapter>

        <Chapter id="criterios" index="07" title="Criterios de diseño">
          <TradeOffs items={dataTradeOffs.filter((t) => !t.question.includes("documental"))} />
        </Chapter>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/engineering/mongodb">
            MongoDB <Arrow />
          </ButtonLink>
          <ButtonLink href="/projects/integracion-cores" variant="outline">
            Proyecto: integración entre cores
          </ButtonLink>
          <ButtonLink href="/engineering/data" variant="outline">
            ← Datos
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
