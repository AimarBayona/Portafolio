import type { Metadata } from "next";
import { experiences, projects } from "@portfolio/content";
import { EvidenceLegend } from "@/components/ui";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectIndex, type ProjectSummary } from "@/components/projects/ProjectIndex";

export const metadata: Metadata = {
  title: "Proyectos",
  description: "Historias técnicas de los proyectos de Aimar Bayona: contexto, problema, arquitectura, decisiones, retos y resultados documentados.",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  // Profesionales primero; la numeración del índice sigue ese orden.
  const ordered = [...projects.filter((p) => p.kind === "professional"), ...projects.filter((p) => p.kind === "portfolio")];
  const summaries: ProjectSummary[] = ordered.map((p) => {
    const exp = experiences.find((e) => e.id === p.experienceId);
    return {
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      layout: p.layout,
      kind: p.kind,
      evidence: p.evidence,
      stack: p.stack,
      company: exp?.company ?? null,
      period: exp?.period.label ?? null,
    };
  });

  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Proyectos" }]}
        eyebrow="Proyectos"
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
      <ProjectIndex projects={summaries} />
    </div>
  );
}
