import type { Metadata } from "next";
import { backendSnippets, backendTradeOffs, EVIDENCE_LABEL, requestFlows } from "@portfolio/content";
import { RequestFlowExplorer } from "@/components/diagrams/RequestFlowExplorer";
import { ScopeNote, TradeOffs } from "@/components/engineering/TradeOffs";
import { Arrow, ButtonLink } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Backend Engineering",
  description: "El recorrido de una petición desde el frontend hasta los servicios Spring Boot y Node.js, la integración por REST y Service Bus y la persistencia.",
  alternates: { canonical: "/engineering/backend" },
};

/** Responsabilidad de cada capa, independiente del contexto. */
const LAYER_RULES = [
  { layer: "Interfaz", owns: "Experiencia, validación de formato, estado de la vista", never: "Reglas de negocio que deban cumplirse siempre" },
  { layer: "Servicios", owns: "Reglas de negocio, autorización, traducción de contratos", never: "Detalles de presentación o del motor de datos" },
  { layer: "Integración", owns: "Sincronización, reintentos, idempotencia entre sistemas", never: "Lógica de la pantalla que la originó" },
  { layer: "Persistencia", owns: "Integridad, operaciones por conjuntos, consultas", never: "Conocimiento de quién consume los datos" },
];

export default function BackendPage() {
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { label: "Backend" }]}
        eyebrow="02 · Backend Engineering"
        title={
          <>
            El recorrido completo <em className="font-display font-normal italic text-primary-ink">de una petición.</em>
          </>
        }
        intro={<p>Del clic del usuario a la fila en Oracle: qué hace cada capa, qué contrato expone y qué tecnologías la sostienen.</p>}
      />

      <div className="mt-10">
        <ScopeNote documented="servicios y lógica de negocio con Java Spring Boot e integración de APIs REST; sincronización entre múltiples cores mediante integraciones y Service Bus (SURA México); APIs con Node.js/Express, Prisma y Mongoose (Fundación Progresar)." />
      </div>

      <div className="mt-14 grid gap-16">
        <Chapter id="recorrido" index="01" title="Recorrido de una petición">
          <p className="mb-6 max-w-2xl leading-relaxed text-foreground">
            Dos contextos documentados, dos arquitecturas. Selecciona un paso o pulsa «Recorrer petición» para seguir la operación capa a capa.
          </p>
          <RequestFlowExplorer flows={requestFlows} evidenceLabels={{ ...EVIDENCE_LABEL }} />
        </Chapter>

        <Chapter id="capas" index="02" title="Responsabilidad por capa">
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">Qué es responsabilidad de cada capa y qué no</caption>
              <thead className="hidden bg-surface-2 sm:table-header-group">
                <tr>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Capa</th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Es responsable de</th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Nunca debería contener</th>
                </tr>
              </thead>
              <tbody>
                {LAYER_RULES.map((r) => (
                  <tr key={r.layer} className="block border-b border-border bg-surface last:border-b-0 sm:table-row">
                    <th scope="row" className="block px-4 pt-4 font-semibold text-foreground sm:table-cell sm:py-4">{r.layer}</th>
                    <td className="block px-4 pt-1 text-foreground sm:table-cell sm:py-4"><span className="sm:hidden text-success">+ </span>{r.owns}</td>
                    <td className="block px-4 pb-4 pt-1 text-muted-foreground sm:table-cell sm:py-4"><span className="sm:hidden text-danger">− </span>{r.never}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Chapter>

        <Chapter id="ejemplos" index="03" title="Ejemplos técnicos">
          <div className="grid gap-4">
            {backendSnippets.map((s) => (
              <CodeBlock key={s.id} snippet={s} />
            ))}
          </div>
        </Chapter>

        <Chapter id="decisiones" index="04" title="Decisiones y trade-offs">
          <TradeOffs items={backendTradeOffs} />
        </Chapter>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/engineering/data">
            Siguiente: Ingeniería de datos <Arrow />
          </ButtonLink>
          <ButtonLink href="/projects/integracion-cores" variant="outline">
            Proyecto: integración entre cores
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
