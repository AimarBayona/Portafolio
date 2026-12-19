import { experiences } from "@portfolio/content";
import { EvidenceBadge, Reveal, Section, Tag } from "@/components/ui";

export function Experience() {
  return (
    <Section
      id="experiencia"
      index="03"
      eyebrow="Experiencia profesional"
      title="Trayectoria profesional."
      intro={<p>Trayectoria, responsabilidades y stack de cada etapa, tal como figuran en el CV y la carta de presentación.</p>}
    >
      <ol className="exp-list relative grid gap-12 border-l border-border pl-6 sm:pl-10">
        {experiences.map((exp, i) => (
          <Reveal as="li" key={exp.id} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -left-[calc(1.5rem+5px)] top-1.5 size-[9px] rounded-full border-2 sm:-left-[calc(2.5rem+5px)] ${
                i === 0 ? "border-primary bg-primary" : "border-border-strong bg-background"
              }`}
            />
            <article aria-labelledby={`${exp.id}-title`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="font-mono text-xs text-muted-foreground">{exp.period.label}</p>
                <EvidenceBadge level={exp.evidence} />
              </div>
              <h3 id={`${exp.id}-title`} className="mt-2 text-xl font-semibold text-foreground">
                {exp.role}
              </h3>
              <p className="mt-1 text-foreground">
                {exp.company} <span className="text-muted-foreground">— {exp.context}</span>
              </p>

              <div className="exp-detail mt-5 grid gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <h4 className="eyebrow">Responsabilidades y contribuciones</h4>
                  <ul className="mt-3 grid gap-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {exp.responsibilities.map((r) => (
                      <li key={r} className="flex gap-3">
                        <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-border-strong" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="grid content-start gap-5 xl:col-span-2">
                  {exp.leadership.length ? (
                    <div className="rounded-md border border-primary/25 bg-primary-soft p-4">
                      <h4 className="eyebrow text-foreground">Liderazgo técnico</h4>
                      <ul className="mt-2 grid gap-2 text-sm text-foreground">
                        {exp.leadership.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {exp.sectors.length ? (
                    <div>
                      <h4 className="eyebrow">Sectores</h4>
                      <p className="mt-2 text-sm text-foreground">{exp.sectors.join(" · ")}</p>
                    </div>
                  ) : null}
                  <div>
                    <h4 className="eyebrow">Stack</h4>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {exp.stack.map((s) => (
                        <li key={s}>
                          <Tag>{s}</Tag>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {exp.outcomes.length ? (
                    <div>
                      <h4 className="eyebrow">Resultados documentados</h4>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {exp.outcomes.join(" ")}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
