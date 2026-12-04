import { projects, type Project } from "@portfolio/content";
import { EcosystemDiagram, IntegrationDiagram, SdkDiagram } from "@/components/diagrams/Diagrams";
import { EvidenceBadge, Reveal, Section, Tag } from "@/components/ui";

const DIAGRAMS = { integration: IntegrationDiagram, sdk: SdkDiagram, ecosystem: EcosystemDiagram } as const;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 text-[0.9375rem] leading-relaxed text-foreground">{children}</dd>
    </div>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <span className="text-muted-foreground">{empty}</span>;
  return (
    <ul className="grid gap-1">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function ProjectSheet({ project, index }: { project: Project; index: number }) {
  const Diagram = project.diagram ? DIAGRAMS[project.diagram] : null;
  return (
    <details className="group rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-200 open:shadow-md hover:border-border-strong">
      <summary className="flex cursor-pointer list-none items-start gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <span className="mt-0.5 font-mono text-xs text-subtle-foreground">{String(index + 1).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-semibold text-foreground">{project.name}</span>
            <EvidenceBadge level={project.evidence} />
            {project.kind === "portfolio" ? <span className="font-mono text-[0.6875rem] text-ev-demo">proyecto demostrativo</span> : null}
          </span>
          <span className="mt-1.5 block text-sm text-muted-foreground">{project.context}</span>
        </span>
        <span aria-hidden="true" className="mt-1 grid size-7 shrink-0 place-items-center rounded-full border border-border transition-transform duration-200 group-open:rotate-45">
          <svg viewBox="0 0 12 12" className="size-3" stroke="currentColor" strokeWidth={1.5}>
            <path d="M6 1v10M1 6h10" />
          </svg>
        </span>
      </summary>
      <div className="grid gap-6 border-t border-border p-5 sm:p-6">
        <dl className="grid gap-5 md:grid-cols-2">
          <Field label="Problema">{project.problem}</Field>
          <Field label="Solución">{project.solution}</Field>
          <Field label="Arquitectura">{project.architecture}</Field>
          <Field label="Responsabilidades">{project.responsibilities.join(" · ")}</Field>
          <Field label="Patrones">{project.patterns.join(" · ")}</Field>
          <Field label="Decisiones técnicas">
            <List items={project.decisions} empty="No documentadas en las fuentes." />
          </Field>
          <Field label="Resultados">
            <List items={project.outcomes} empty="Sin resultados cuantificados en las fuentes." />
          </Field>
          <Field label="Evidencias disponibles">
            <List items={project.evidenceNotes} empty="—" />
          </Field>
        </dl>
        <div>
          <p className="eyebrow">Stack</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {project.stack.map((s) => (
              <li key={s}>
                <Tag>{s}</Tag>
              </li>
            ))}
          </ul>
        </div>
        {Diagram ? <Diagram /> : null}
      </div>
    </details>
  );
}

export function Projects() {
  const professional = projects.filter((p) => p.kind === "professional");
  const demos = projects.filter((p) => p.kind === "portfolio");
  return (
    <Section
      id="proyectos"
      index="05"
      eyebrow="Selected projects"
      title="Proyectos con ficha técnica."
      intro={<p>Los proyectos profesionales proceden del CV. El ecosistema de este portafolio aparece por separado como proyecto demostrativo.</p>}
    >
      <div className="grid gap-3">
        {professional.map((p, i) => (
          <Reveal key={p.id}>
            <ProjectSheet project={p} index={i} />
          </Reveal>
        ))}
      </div>
      <p className="eyebrow mt-10">Proyecto propio · demostrativo</p>
      <div className="mt-3 grid gap-3">
        {demos.map((p, i) => (
          <Reveal key={p.id}>
            <ProjectSheet project={p} index={professional.length + i} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
