import { capabilities } from "@portfolio/content";
import { EvidenceBadge, EvidenceLegend, Reveal, Section } from "@/components/ui";

export function Capabilities() {
  return (
    <Section
      id="capacidades"
      index="04"
      eyebrow="Capacidades de ingeniería"
      title="Capacidades organizadas por dominio, con su nivel de evidencia."
      intro={<p>Sin porcentajes ni barras de nivel: cada capacidad indica de dónde procede su respaldo.</p>}
      aside={<EvidenceLegend className="flex-col items-start" />}
    >
      <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
        {capabilities.map((cap, i) => (
          <Reveal key={cap.id} as="article" delay={(i % 2) * 60} className="bg-surface p-5 sm:p-6">
            <h3 className="font-semibold text-foreground">{cap.domain}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{cap.summary}</p>
            <ul className="mt-4 grid gap-2">
              {cap.items.map((item) => (
                <li key={item.label} className="flex items-start justify-between gap-3 border-t border-border pt-2 text-sm">
                  <span className="text-foreground">{item.label}</span>
                  <EvidenceBadge level={item.evidence} />
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
