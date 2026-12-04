import { architectureConcepts, leadership, type EvidenceLevel } from "@portfolio/content";
import { Arrow, ButtonLink, EvidenceBadge, Reveal, Section } from "@/components/ui";

export function ArchitectureSection() {
  // Sólo se muestran conceptos con evidencia; los no documentados quedan en docs/CONTENT.md.
  const shown = architectureConcepts.filter((c): c is typeof c & { status: EvidenceLevel } => c.status !== "not-documented");
  return (
    <Section
      id="arquitectura"
      index="06"
      eyebrow="Architecture & engineering"
      title="Pensamiento arquitectónico con evidencia."
      intro={<p>Cada estilo se clasifica por su respaldo: experiencia profesional, experiencia complementaria o demostración en este portafolio.</p>}
      aside={
        <ButtonLink href="/architecture" variant="outline">
          ADRs y diagramas <Arrow />
        </ButtonLink>
      }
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
      index="07"
      eyebrow="Technical leadership"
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
    </Section>
  );
}
