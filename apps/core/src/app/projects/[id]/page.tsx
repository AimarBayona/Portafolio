import type { Metadata } from "next";
import { Scramble } from "@/components/ui/scramble-text";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { EVIDENCE_LABEL, experiences, MAP_NODES, projects, requestFlows, type Project } from "@portfolio/content";
import { EcosystemDiagram, IntegrationDiagram, SdkDiagram, SequenceDiagram } from "@/components/diagrams/Diagrams";
import { ModulesMap, PlatformsMap } from "@/components/diagrams/DomainDiagrams";
import { RequestFlowExplorer } from "@/components/diagrams/RequestFlowExplorer";
import { CareerTimeline } from "@/components/projects/CareerTimeline";
import { Arrow, EvidenceBadge, Tag } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter } from "@/components/ui/page-header";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);
  if (!project) return {};
  return {
    title: project.name,
    description: `${project.tagline} ${project.problem}`,
    alternates: { canonical: `/projects/${project.id}` },
    openGraph: { title: project.name, description: project.tagline, url: `/projects/${project.id}` },
  };
}

/** Visualización de arquitectura según la naturaleza del proyecto. */
function ArchitectureVisual({ project }: { project: Project }) {
  const exp = experiences.find((e) => e.id === project.experienceId);
  const labels = { ...EVIDENCE_LABEL } as Record<string, string>;
  switch (project.layout) {
    case "library":
      return <SdkDiagram />;
    case "flow":
      return (
        <div className="grid gap-4">
          <IntegrationDiagram />
          <RequestFlowExplorer flows={requestFlows} evidenceLabels={labels} initialFlow="corporativo" single />
        </div>
      );
    case "platforms":
      return <PlatformsMap />;
    case "modules":
      return <ModulesMap sectors={exp?.sectors ?? []} />;
    case "fullstack":
      return <RequestFlowExplorer flows={requestFlows} evidenceLabels={labels} initialFlow="fundacion" single />;
    case "ecosystem":
      return (
        <div className="grid gap-4 xl:grid-cols-2">
          <EcosystemDiagram />
          <SequenceDiagram />
        </div>
      );
  }
}

function Prose({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 text-[1.0625rem] leading-relaxed text-foreground">{children}</div>;
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const index = projects.findIndex((p) => p.id === id);
  const project = projects[index];
  if (!project) notFound();

  const exp = experiences.find((e) => e.id === project.experienceId);
  const prev = projects[index - 1];
  const next = projects[index + 1];
  const isDemo = project.kind === "portfolio";

  // Integraciones: piezas del mapa E2E cuyo stack coincide con el del proyecto (sólo capas de integración y datos).
  const integrations = MAP_NODES.filter(
    (n) => ["api", "services", "integration", "data"].includes(n.domain) && n.evidence !== "reference" && n.tech.some((t) => project.stack.includes(t)),
  );

  // Capítulos: sólo los que tienen información documentada. La ausencia de datos no se
  // convierte en una sección; se nombra en una línea dentro de «Evidencia».
  const hasEvidence = project.outcomes.length > 0 || project.evidenceNotes.length > 0 || project.snippets.length > 0 || project.learnings.length > 0;
  const chapters = [
    { id: "contexto", title: "Contexto" },
    { id: "responsabilidades", title: "Responsabilidades y contribución" },
    { id: "arquitectura", title: "Arquitectura" },
    { id: "tecnologias", title: "Tecnologías e integraciones" },
    ...(project.decisions.length ? [{ id: "decisiones", title: "Decisiones técnicas" }] : []),
    ...(project.challenges.length ? [{ id: "problemas", title: "Problemas técnicos resueltos" }] : []),
    ...(hasEvidence ? [{ id: "evidencia", title: "Evidencia" }] : []),
  ];
  const num = (cid: string) => String(chapters.findIndex((c) => c.id === cid) + 1).padStart(2, "0");

  return (
    <article aria-labelledby="project-title">
      <div aria-hidden="true" className="reading-progress fixed inset-x-0 top-0 z-[var(--z-toast)] h-0.5 bg-accent" />

      {/* Cabecera: banda inversa para el proyecto propio, editorial clara para los profesionales. */}
      <header className={isDemo ? "bg-surface-inverse text-inverse-foreground" : "border-b border-border"}>
        <div className="container-pf pb-12 pt-10 sm:pb-16 sm:pt-14">
          <nav aria-label="Ruta de navegación" className={`text-sm ${isDemo ? "opacity-80" : "text-muted-foreground"}`}>
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="rounded-sm hover:underline">Inicio</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/projects" className="rounded-sm hover:underline">Proyectos</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className={isDemo ? "" : "text-foreground"}>{project.name}</li>
            </ol>
          </nav>
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[var(--tracking-label)]">
                <span className={isDemo ? "text-accent-inverse" : "text-muted-foreground"}>Proyecto {String(index + 1).padStart(2, "0")}</span>
                {isDemo ? <span className="rounded-full border border-current px-2 py-0.5 normal-case tracking-normal">Demostración</span> : <EvidenceBadge level={project.evidence} />}
              </p>
              <h1 id="project-title" className="mt-4 text-[length:var(--text-display)] font-semibold leading-[var(--leading-tight)] tracking-[var(--tracking-tight)]">
                <Scramble delay={120}>{project.name}</Scramble>
              </h1>
              <p className={`mt-5 max-w-2xl text-xl leading-snug ${isDemo ? "opacity-85" : "text-muted-foreground"}`}>{project.tagline}</p>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm lg:col-span-4">
              <div className="col-span-2">
                <dt className={`eyebrow ${isDemo ? "!text-inverse-foreground opacity-75" : ""}`}>Empresa y sector</dt>
                <dd className="mt-1">{exp ? `${exp.company} — ${exp.context}` : project.context}</dd>
              </div>
              <div>
                <dt className={`eyebrow ${isDemo ? "!text-inverse-foreground opacity-75" : ""}`}>Rol</dt>
                <dd className="mt-1">{exp?.role ?? "Autor"}</dd>
              </div>
              <div>
                <dt className={`eyebrow ${isDemo ? "!text-inverse-foreground opacity-75" : ""}`}>Periodo</dt>
                <dd className="mt-1">{exp?.period.label ?? "En evolución"}</dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      <div className="container-pf grid gap-10 py-12 lg:grid-cols-12 lg:py-16">
        {/* Índice de capítulos: chips desplazables en móvil, columna fija desde lg. */}
        <nav aria-label="Capítulos del proyecto" className="lg:col-span-3">
          <ol className="-mx-[var(--container-pad)] flex gap-2 overflow-x-auto px-[var(--container-pad)] pb-1 lg:sticky lg:top-24 lg:mx-0 lg:grid lg:gap-1 lg:overflow-visible lg:px-0">
            {chapters.map((c, i) => (
              <li key={c.id} className="shrink-0">
                <a
                  href={`#${c.id}`}
                  className="flex min-h-10 items-center gap-3 rounded-full border border-border px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground lg:rounded-md lg:border-transparent lg:px-2 lg:hover:bg-surface-2"
                >
                  <span className="font-mono text-[0.6875rem] text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                  <span className="whitespace-nowrap">{c.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-14 lg:col-span-9">
          <Chapter id="contexto" index={num("contexto")} title="Contexto">
            <Prose>
              <p>{project.context}</p>
              <p className="border-l-2 border-accent pl-4 text-xl leading-snug">{project.problem}</p>
              {project.businessNeed ? <Labeled label="Necesidad de negocio"><p>{project.businessNeed}</p></Labeled> : null}
              {project.objective ? <Labeled label="Objetivo"><p>{project.objective}</p></Labeled> : null}
            </Prose>
          </Chapter>

          <Chapter id="responsabilidades" index={num("responsabilidades")} title="Responsabilidades y contribución">
            <div className="grid gap-6 md:grid-cols-2">
              <Labeled label="Responsabilidades personales">
                <ul className="grid gap-2">
                  {project.responsibilities.map((r) => (
                    <li key={r} className="flex gap-3 text-foreground">
                      <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-primary-ink" />
                      {r}
                    </li>
                  ))}
                </ul>
              </Labeled>
              <Labeled label="Contribución">
                <p className="leading-relaxed text-foreground">{project.solution}</p>
              </Labeled>
            </div>
            {!isDemo ? (
              <div className="mt-6">
                <CareerTimeline highlight={project.experienceId} />
              </div>
            ) : null}
          </Chapter>

          <Chapter id="arquitectura" index={num("arquitectura")} title="Arquitectura">
            <Prose>
              <p>{project.architecture}</p>
            </Prose>
            {project.flow?.length ? (
              <div className="mt-6">
                <p className="eyebrow">Flujo de información (conceptual)</p>
                <ol className="mt-3 grid gap-2">
                  {project.flow.map((step, i) => (
                    <li key={step} className="grid grid-cols-[2rem_1fr] items-baseline gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm text-foreground">
                      <span className="font-mono text-xs text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            <div className="mt-6">
              <ArchitectureVisual project={project} />
            </div>
            <div className="mt-6">
              <p className="eyebrow">Patrones</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {project.patterns.map((p) => (
                  <li key={p}><Tag>{p}</Tag></li>
                ))}
              </ul>
            </div>
            {project.id === "sdk-sura" ? (
              <Link href="/sdk-playground" className="group/sdk mt-6 flex items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong">
                <span>
                  <span className="eyebrow block">Demostración técnica</span>
                  <span className="mt-1 block font-semibold text-foreground">SDK Playground: contrato, validación, estados y eventos de un componente compartido</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">Implementación propia; no reproduce el SDK corporativo.</span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-hover/sdk:translate-x-1">→</span>
              </Link>
            ) : null}
          </Chapter>

          <Chapter id="tecnologias" index={num("tecnologias")} title="Tecnologías e integraciones">
            <div className="grid gap-6">
              <Labeled label="Stack utilizado">
                <ul className="flex flex-wrap gap-1.5">
                  {project.stack.map((s) => (
                    <li key={s}><Tag>{s}</Tag></li>
                  ))}
                </ul>
              </Labeled>
              {integrations.length ? (
                <Labeled label="Dónde encaja en el ciclo E2E">
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {integrations.map((n) => (
                      <li key={n.id} className="rounded-md border border-border bg-surface p-3">
                        <p className="text-sm font-semibold text-foreground">{n.label}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{n.responsibility}</p>
                      </li>
                    ))}
                  </ul>
                  <Link href="/engineering#ciclo-e2e" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary-ink">
                    <span className="link-draw">Ver el ciclo completo de una tarea</span> <Arrow />
                  </Link>
                </Labeled>
              ) : null}
            </div>
          </Chapter>

          {project.decisions.length ? (
            <Chapter id="decisiones" index={num("decisiones")} title="Decisiones técnicas">
              <ol className="grid gap-3">
                {project.decisions.map((d, i) => (
                  <li key={d} className="flex gap-4 rounded-md border border-border bg-surface p-4">
                    <span className="font-mono text-xs text-subtle-foreground">D{i + 1}</span>
                    <span className="text-foreground">
                      {d.split(/(ADR-\d{3})/).map((part) =>
                        /^ADR-\d{3}$/.test(part) ? (
                          <Link key={part} href={`/architecture#${part.toLowerCase()}`} className="font-mono text-sm text-primary-ink underline decoration-1 underline-offset-4">
                            {part}
                          </Link>
                        ) : (
                          part
                        ),
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </Chapter>
          ) : null}

          {project.challenges.length ? (
            <Chapter id="problemas" index={num("problemas")} title="Problemas técnicos resueltos">
              <ol className="grid gap-3">
                {project.challenges.map((c, i) => (
                  <li key={c.challenge} className="grid overflow-hidden rounded-md border border-border md:grid-cols-2">
                    <div className="bg-surface-2 p-4">
                      <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Problema {i + 1}</p>
                      <p className="mt-1.5 text-foreground">{c.challenge}</p>
                    </div>
                    <div className="border-t border-border bg-surface p-4 md:border-l md:border-t-0">
                      <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-primary-ink">Cómo se resolvió</p>
                      <p className="mt-1.5 text-foreground">{c.solution}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Chapter>
          ) : null}

          {hasEvidence ? (
            <Chapter id="evidencia" index={num("evidencia")} title="Evidencia">
              <div className="grid gap-6">
                {project.outcomes.length ? (
                  <ul className="grid gap-3">
                    {project.outcomes.map((o) => (
                      <li key={o} className="rounded-md border border-border bg-surface p-4 text-foreground">{o}</li>
                    ))}
                  </ul>
                ) : null}
                {project.snippets.length ? (
                  <div className="grid gap-4">
                    {project.snippets.map((s) => (
                      <CodeBlock key={s.id} snippet={s} />
                    ))}
                  </div>
                ) : null}
                {project.learnings.length ? (
                  <Labeled label="Lo que enseñó la implementación">
                    <ol className="grid gap-3">
                      {project.learnings.map((l, i) => (
                        <li key={l} className="flex gap-4">
                          <span className="font-display text-2xl italic leading-none text-primary-ink">{i + 1}</span>
                          <p className="text-foreground">{l}</p>
                        </li>
                      ))}
                    </ol>
                  </Labeled>
                ) : null}
                <ul className="grid gap-1 text-sm text-muted-foreground">
                  {project.evidenceNotes.map((n) => (
                    <li key={n}>— {n}</li>
                  ))}
                  {!isDemo ? <li>— {EVIDENCE_LABEL[project.evidence]} según el CV y la carta. No constan métricas cuantitativas.</li> : null}
                </ul>
              </div>
            </Chapter>
          ) : null}

          <nav aria-label="Otros proyectos" className="grid gap-3 sm:grid-cols-2">
            {prev ? (
              <Link href={`/projects/${prev.id}`} className="group/nav rounded-lg border border-border p-5 transition-colors hover:border-border-strong hover:bg-surface">
                <span className="font-mono text-xs text-muted-foreground">← Anterior</span>
                <span className="mt-1 block font-semibold text-foreground">{prev.name}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/projects/${next.id}`} className="group/nav rounded-lg border border-border p-5 text-right transition-colors hover:border-border-strong hover:bg-surface">
                <span className="font-mono text-xs text-muted-foreground">Siguiente →</span>
                <span className="mt-1 block font-semibold text-foreground">{next.name}</span>
              </Link>
            ) : (
              <Link href="/projects" className="rounded-lg border border-border p-5 text-right transition-colors hover:border-border-strong hover:bg-surface">
                <span className="font-mono text-xs text-muted-foreground">Índice →</span>
                <span className="mt-1 block font-semibold text-foreground">Todos los proyectos</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </article>
  );
}
