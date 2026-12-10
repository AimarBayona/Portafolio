import type { Metadata } from "next";
import Link from "next/link";
import { experiences, projects, type Project } from "@portfolio/content";
import { EvidenceBadge, EvidenceLegend, Reveal } from "@/components/ui";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Proyectos",
  description: "Historias técnicas de los proyectos de Aimar Bayona: contexto, problema, arquitectura, decisiones, retos y resultados documentados.",
  alternates: { canonical: "/projects" },
};

const LAYOUT_LABEL: Record<Project["layout"], string> = {
  library: "Librerías compartidas",
  flow: "Integración de sistemas",
  platforms: "Plataformas gestionadas",
  modules: "Módulos funcionales",
  fullstack: "Full stack",
  ecosystem: "Microfrontends",
};

function ProjectRow({ project, index }: { project: Project; index: number }) {
  const exp = experiences.find((e) => e.id === project.experienceId);
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group/row relative grid gap-4 px-1 py-7 transition-colors duration-200 sm:grid-cols-[4rem_1fr_auto] sm:gap-6 sm:px-4 sm:py-9 md:hover:bg-surface"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 origin-top scale-y-0 bg-accent transition-transform duration-300 ease-emphasized group-hover/row:scale-y-100 group-focus-visible/row:scale-y-100" />
      <span className="font-mono text-sm text-subtle-foreground">{String(index + 1).padStart(2, "0")}</span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <EvidenceBadge level={project.evidence} />
          <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">{LAYOUT_LABEL[project.layout]}</span>
        </span>
        <span className="mt-3 block text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-[length:var(--text-2xl)]">{project.name}</span>
        <span className="mt-2 block max-w-2xl text-base leading-relaxed text-muted-foreground">{project.tagline}</span>
        <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {exp ? (
            <>
              <span className="text-foreground">{exp.company}</span>
              <span className="font-mono text-xs">{exp.period.label}</span>
            </>
          ) : (
            <span className="text-foreground">Proyecto propio · código abierto en este repositorio</span>
          )}
        </span>
        <span className="mt-4 flex flex-wrap gap-1.5">
          {project.stack.slice(0, 6).map((s) => (
            <span key={s} className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
              {s}
            </span>
          ))}
        </span>
      </span>
      <span aria-hidden="true" className="hidden size-12 place-items-center self-center rounded-full border border-border text-foreground transition-[transform,background-color,border-color] duration-300 ease-emphasized group-hover/row:-rotate-45 group-hover/row:border-foreground group-hover/row:bg-surface-inverse group-hover/row:text-inverse-foreground sm:grid">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </span>
    </Link>
  );
}

export default function ProjectsPage() {
  const professional = projects.filter((p) => p.kind === "professional");
  const demos = projects.filter((p) => p.kind === "portfolio");
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Proyectos" }]}
        eyebrow="Selected projects"
        title={
          <>
            Cada proyecto, <em className="font-display font-normal italic text-primary-ink">una historia técnica.</em>
          </>
        }
        intro={
          <p>
            Contexto, problema, arquitectura, decisiones y resultados, contados sólo con lo que consta en el CV y la carta. Lo que no está documentado se
            declara, no se inventa.
          </p>
        }
        aside={<EvidenceLegend className="flex-col items-start" />}
      />

      <section aria-labelledby="prof-title" className="mt-14">
        <div className="flex items-baseline justify-between border-b border-border-strong pb-3">
          <h2 id="prof-title" className="eyebrow text-foreground">Trayectoria profesional</h2>
          <span className="font-mono text-xs text-muted-foreground">{professional.length} proyectos</span>
        </div>
        <ol className="divide-y divide-border">
          {professional.map((p, i) => (
            <Reveal as="li" key={p.id}>
              <ProjectRow project={p} index={i} />
            </Reveal>
          ))}
        </ol>
      </section>

      <section aria-labelledby="demo-title" className="mt-16">
        <div className="flex items-baseline justify-between border-b border-border-strong pb-3">
          <h2 id="demo-title" className="eyebrow text-foreground">Proyecto propio · demostrativo</h2>
          <span className="font-mono text-xs text-muted-foreground">No comercial</span>
        </div>
        <ol className="divide-y divide-border">
          {demos.map((p, i) => (
            <Reveal as="li" key={p.id}>
              <ProjectRow project={p} index={professional.length + i} />
            </Reveal>
          ))}
        </ol>
      </section>
    </div>
  );
}
