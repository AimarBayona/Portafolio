"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { EvidenceLevel, Project } from "@portfolio/content";
import { EvidenceBadge } from "@/components/ui/evidence";

/** Lo mínimo que la lista necesita: el servidor no envía snippets ni retos al cliente. */
export type ProjectSummary = {
  id: string;
  name: string;
  tagline: string;
  layout: Project["layout"];
  kind: Project["kind"];
  evidence: EvidenceLevel;
  stack: string[];
  company: string | null;
  period: string | null;
};

const LAYOUT_LABEL: Record<Project["layout"], string> = {
  library: "Librerías compartidas",
  flow: "Integración de sistemas",
  platforms: "Plataformas gestionadas",
  modules: "Módulos funcionales",
  fullstack: "Full stack",
  ecosystem: "Microfrontends",
};

/**
 * Áreas derivadas de datos documentados (stack y tipo de proyecto), no etiquetadas a mano:
 * un proyecto aparece en un área sólo si su ficha lo respalda.
 */
const AREAS = [
  { id: "all", label: "Todos", test: () => true },
  { id: "frontend", label: "Frontend", test: (p: ProjectSummary) => p.stack.some((s) => /^(React|Next\.js|Angular|Vue|Svelte)/.test(s)) },
  { id: "servicios", label: "Servicios e integración", test: (p: ProjectSummary) => p.stack.some((s) => /^(Java|Spring Boot|Node\.js|Express|REST|Service Bus)$/.test(s)) },
  { id: "datos", label: "Datos", test: (p: ProjectSummary) => p.stack.some((s) => /^(Oracle|PL\/SQL|SQL|MongoDB|MySQL|Prisma|Mongoose)$/.test(s)) },
  { id: "arquitectura", label: "Arquitectura", test: (p: ProjectSummary) => p.layout === "library" || p.layout === "ecosystem" },
  { id: "laboratorio", label: "Laboratorio", test: (p: ProjectSummary) => p.kind === "portfolio" },
] as const;

type AreaId = (typeof AREAS)[number]["id"];
const isArea = (v: string | null): v is AreaId => AREAS.some((a) => a.id === v);

// Estado en la URL (?area=…): compartible y con historial, sin leer searchParams en el
// servidor (la página sigue siendo estática).
const EVENT = "pf:area";
function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(EVENT, cb);
  };
}
function readArea(): AreaId {
  const v = new URLSearchParams(window.location.search).get("area");
  return isArea(v) ? v : "all";
}
function setArea(id: AreaId) {
  const url = new URL(window.location.href);
  if (id === "all") url.searchParams.delete("area");
  else url.searchParams.set("area", id);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(EVENT));
}

function ProjectRow({ project, index }: { project: ProjectSummary; index: number }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="spotlight group/row relative grid gap-4 px-1 py-7 transition-colors duration-200 sm:grid-cols-[4rem_1fr_auto] sm:gap-6 sm:px-4 sm:py-9"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 origin-top scale-y-0 bg-accent transition-transform duration-300 ease-emphasized group-hover/row:scale-y-100 group-focus-visible/row:scale-y-100" />
      <span className="font-mono text-sm text-subtle-foreground">{String(index + 1).padStart(2, "0")}</span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <EvidenceBadge level={project.evidence} />
          <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">{LAYOUT_LABEL[project.layout]}</span>
        </span>
        <span className="mt-3 block text-2xl font-semibold leading-tight tracking-tight text-foreground transition-transform duration-300 ease-emphasized sm:text-[length:var(--text-2xl)] md:group-hover/row:translate-x-1">
          {project.name}
        </span>
        <span className="mt-2 block max-w-2xl text-base leading-relaxed text-muted-foreground">{project.tagline}</span>
        <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {project.company ? (
            <>
              <span className="text-foreground">{project.company}</span>
              {project.period ? <span className="font-mono text-xs">{project.period}</span> : null}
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

export function ProjectIndex({ projects }: { projects: ProjectSummary[] }) {
  const area = useSyncExternalStore(subscribe, readArea, () => "all" as AreaId);
  const test = AREAS.find((a) => a.id === area)!.test;
  // La numeración es la del índice completo: el filtro no renumera los proyectos.
  const numbered = projects.map((p, n) => ({ p, n }));
  const shown = numbered.filter(({ p }) => test(p));
  const professional = shown.filter(({ p }) => p.kind === "professional");
  const demos = shown.filter(({ p }) => p.kind === "portfolio");

  return (
    <div className="mt-12">
      <div role="group" aria-label="Filtrar proyectos por área" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {AREAS.map((a) => {
          const count = projects.filter((p) => a.test(p)).length;
          const active = a.id === area;
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={active}
              onClick={() => setArea(a.id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-[background-color,border-color,color,transform] duration-200 ease-emphasized active:scale-95 ${
                active ? "border-surface-inverse bg-surface-inverse text-inverse-foreground" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground"
              }`}
            >
              {a.label}
              <span className={`font-mono text-[0.6875rem] ${active ? "opacity-70" : "text-subtle-foreground"}`}>{count}</span>
            </button>
          );
        })}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {shown.length === 1 ? "1 proyecto" : `${shown.length} proyectos`}
      </p>

      <div className="mt-8">
        <GroupFromNumbered id="prof-title" title="Trayectoria profesional" note={`${professional.length} ${professional.length === 1 ? "proyecto" : "proyectos"}`} rows={professional} area={area} />
        <GroupFromNumbered id="demo-title" title="Proyecto propio · demostrativo" note="No comercial" rows={demos} area={area} />
      </div>
    </div>
  );
}

function GroupFromNumbered({ rows, ...rest }: { id: string; title: string; note: string; rows: { p: ProjectSummary; n: number }[]; area: AreaId }) {
  if (!rows.length) return null;
  return (
    <section aria-labelledby={rest.id} className="mt-12 first:mt-0">
      <div className="flex items-baseline justify-between border-b border-border-strong pb-3">
        <h2 id={rest.id} className="eyebrow text-foreground">
          {rest.title}
        </h2>
        <span className="font-mono text-xs text-muted-foreground">{rest.note}</span>
      </div>
      <ol key={rest.area} className="divide-y divide-border">
        {rows.map(({ p, n }, i) => (
          <li key={p.id} className="pf-enter" style={{ animationDelay: `${i * 60}ms` }}>
            <ProjectRow project={p} index={n} />
          </li>
        ))}
      </ol>
    </section>
  );
}
