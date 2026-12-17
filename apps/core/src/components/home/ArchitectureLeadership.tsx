import Link from "next/link";
import { adrs, architectureConcepts, leadership, type EvidenceLevel } from "@portfolio/content";
import { EvidenceBadge, Reveal, Section } from "@/components/ui";

/** Estilos arquitectónicos con su respaldo. Se muestra en /architecture. */
export function ArchitectureSection() {
  // Sólo se muestran conceptos con evidencia; los no documentados quedan en docs/CONTENT.md.
  const shown = architectureConcepts.filter((c): c is typeof c & { status: EvidenceLevel } => c.status !== "not-documented");
  return (
    <Section
      id="estilos"
      eyebrow="Estilos arquitectónicos"
      title="Pensamiento arquitectónico con evidencia."
      intro={<p>Cada estilo se clasifica por su respaldo: experiencia profesional, experiencia complementaria o demostración en este portafolio.</p>}
    >
      <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
        {shown.map((c, i) => (
          <Reveal as="li" key={c.name} delay={(i % 2) * 60} className="flex flex-col gap-3 bg-surface p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-foreground">{c.name}</h3>
              <EvidenceBadge level={c.status} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{c.note}</p>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}

export function LeadershipSection() {
  return (
    <Section
      id="liderazgo"
      index="04"
      eyebrow="Liderazgo técnico"
      title="Liderazgo técnico respaldado por ejemplos."
      intro={<p>Sólo prácticas con un ejemplo concreto en las fuentes. Mentoría y code reviews no figuran en la documentación y no se presentan.</p>}
    >
      <ol className="grid gap-3">
        {leadership.map((l, i) => (
          <Reveal as="li" key={l.practice} className="grid gap-3 rounded-lg border border-border bg-surface p-5 sm:grid-cols-[3rem_1fr_auto] sm:items-start">
            <span className="font-mono text-sm text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="font-semibold text-foreground">{l.practice}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{l.example}</p>
            </div>
            <EvidenceBadge level={l.evidence} />
          </Reveal>
        ))}
      </ol>
      <DecisionMethod />
    </Section>
  );
}

/**
 * Cómo se toma una decisión, con un ejemplo real de este portafolio (ADR-001). Cada paso
 * muestra el texto del propio registro: el método se comprueba, no se declara.
 */
function DecisionMethod() {
  const adr = adrs[0];
  if (!adr) return null;
  const steps = [
    { title: "Contexto", body: adr.context },
    { title: "Restricciones", body: adr.constraints.join(" · ") },
    { title: "Alternativas", body: adr.alternatives.map((a) => `${a.option}: ${a.reason}`).join(" ") },
    { title: "Decisión", body: adr.decision },
    { title: "Límites asumidos", body: adr.limitations.join(" · ") },
  ];
  return (
    <Reveal className="mt-10 rounded-lg border border-border bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="eyebrow">Cómo tomo decisiones</p>
          <h3 className="mt-2 text-lg font-semibold text-foreground">De la restricción al registro, con un ejemplo de este portafolio: {adr.id}.</h3>
        </div>
        <Link href={`/architecture#${adr.id.toLowerCase()}`} className="link-draw text-sm text-foreground">
          Explorar los ADRs <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ol className="mt-6 grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-surface p-4">
            <span className="font-mono text-xs text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-1 text-sm font-semibold text-foreground">{s.title}</p>
            <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{s.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-subtle-foreground">El método se aplica a las decisiones de este portafolio; las de proyectos corporativos no se publican.</p>
    </Reveal>
  );
}
