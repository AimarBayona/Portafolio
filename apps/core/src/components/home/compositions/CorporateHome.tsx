"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { EVIDENCE_SHORT } from "@portfolio/content";
import { ButtonAnchor, ButtonLink, EvidenceBadge } from "@/components/ui";
import { CV_PDF } from "@/config/site";
import { home } from "./home-model";

const TOC = [
  { id: "c-perfil", label: "Perfil" },
  { id: "c-experiencia", label: "Experiencia" },
  { id: "c-proyectos", label: "Proyectos" },
  { id: "c-competencias", label: "Competencias" },
  { id: "c-laboratorio", label: "Laboratorios" },
  { id: "c-contacto", label: "Contacto" },
] as const;

function Numbered({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-28 border-t-2 border-foreground pt-5">
      <h2 id={`${id}-t`} className="flex items-baseline gap-3 text-xl font-semibold text-foreground">
        <span className="font-mono text-sm text-muted-foreground">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/**
 * Classic Corporate: banda institucional con ficha del candidato, índice numerado fijo y
 * secciones delimitadas; proyectos y competencias en tablas, pensadas para selección.
 */
export default function CorporateHome() {
  const { profile, current, timeline, complementary, professionalProjects, demoProjects, labs, education, email, phone } = home;
  const ficha: [string, string][] = [
    ["Rol actual", `${current.role} · ${current.company}`],
    ["Periodo", current.period.label],
    ["Ubicación", profile.location],
    ["Formación", education ? `${education.degree} — ${education.institution}` : "—"],
    ["Idiomas", profile.languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")],
    ["Inicio de trayectoria", String(profile.careerStartYear)],
  ];
  return (
    <div data-component="CorporateHome · components/home/compositions/CorporateHome.tsx">
      <section aria-labelledby="corp-title" className="border-b border-border bg-surface">
        <div className="container-pf grid gap-8 py-10 lg:grid-cols-12 lg:py-14">
          <div className="lg:col-span-7">
            <p className="eyebrow">{profile.roles.join(" · ")}</p>
            <h1 id="corp-title" className="mt-3 text-3xl font-semibold text-foreground sm:text-[length:var(--text-3xl)]">
              {profile.name}
            </h1>
            <p className="mt-2 text-lg text-foreground">{profile.headline}</p>
            <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">{profile.positioning}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonAnchor href={CV_PDF.href} download={CV_PDF.fileName} variant="secondary">
                Descargar CV (PDF)
              </ButtonAnchor>
              <ButtonLink href="/projects" variant="outline">
                Proyectos
              </ButtonLink>
            </div>
          </div>
          <dl className="grid content-start overflow-hidden rounded-md border border-border lg:col-span-5">
            {ficha.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 border-b border-border px-4 py-2.5 text-sm last:border-b-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="container-pf grid gap-10 py-12 lg:grid-cols-12">
        <nav aria-label="Índice de la portada" className="lg:col-span-3">
          <ol className="grid gap-1 text-sm lg:sticky lg:top-32">
            {TOC.map((t, i) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="flex min-h-9 items-center gap-3 border-l-2 border-border px-3 text-muted-foreground hover:border-foreground hover:text-foreground">
                  <span className="font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>
                  {t.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-12 lg:col-span-9">
          <Numbered id="c-perfil" n={1} title="Perfil">
            <div className="grid gap-3 leading-relaxed text-foreground">
              {profile.summary.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </Numbered>

          <Numbered id="c-experiencia" n={2} title="Experiencia">
            <ol className="grid gap-6">
              {[...timeline, ...complementary].map((e) => (
                <li key={e.id} className="grid gap-2 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <p className="font-mono text-xs text-muted-foreground">{e.period.label}</p>
                  <div>
                    <p className="font-semibold text-foreground">{e.role}</p>
                    <p className="text-sm text-muted-foreground">
                      {e.company} — {e.context}
                    </p>
                    <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-foreground">
                      {e.responsibilities.slice(0, 3).map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </Numbered>

          <Numbered id="c-proyectos" n={3} title="Proyectos">
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <caption className="sr-only">Proyectos con contexto, stack y nivel de evidencia</caption>
                <thead className="bg-surface-2 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">Proyecto</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Stack principal</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Evidencia</th>
                  </tr>
                </thead>
                <tbody>
                  {[...professionalProjects, ...demoProjects].map((p) => (
                    <tr key={p.id} className="border-t border-border align-top">
                      <th scope="row" className="px-4 py-3 font-normal">
                        <Link href={`/projects/${p.id}`} className="font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
                          {p.name}
                        </Link>
                        <span className="mt-0.5 block text-muted-foreground">{p.tagline}</span>
                      </th>
                      <td className="px-4 py-3 text-muted-foreground">{p.stack.slice(0, 4).join(", ")}</td>
                      <td className="px-4 py-3">
                        <EvidenceBadge level={p.evidence} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Numbered>

          <Numbered id="c-competencias" n={4} title="Competencias">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-border p-4">
                <dt className="eyebrow">Especialidad</dt>
                <dd className="mt-2 text-foreground">{profile.strengths.primary.join(", ")}</dd>
              </div>
              <div className="rounded-md border border-border p-4">
                <dt className="eyebrow">Complementarias</dt>
                <dd className="mt-2 text-foreground">{profile.strengths.complementary.join(", ")}</dd>
              </div>
            </dl>
            <Link href="/engineering" className="mt-4 inline-block text-sm text-foreground underline decoration-border-strong underline-offset-4">
              Mapa completo con nivel de evidencia
            </Link>
          </Numbered>

          <Numbered id="c-laboratorio" n={5} title="Laboratorios">
            <ul className="grid gap-2">
              {labs.map((l) => (
                <li key={l.frameId}>
                  <Link href={`/lab/${l.frameId}`} className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-border px-4 py-3 hover:bg-surface-2">
                    <span className="font-medium text-foreground">
                      {l.meta.label} {l.meta.version} — {l.title}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{l.relation}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Numbered>

          <Numbered id="c-contacto" n={6} title="Contacto">
            <ul className="grid gap-1 text-foreground">
              {[email, phone].map((c) =>
                c ? (
                  <li key={c.kind}>
                    <a href={c.href!} className="underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
                      {c.label}
                    </a>
                  </li>
                ) : null,
              )}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">Niveles de evidencia: {Object.values(EVIDENCE_SHORT).join(" · ")}.</p>
          </Numbered>
        </div>
      </div>
    </div>
  );
}
