"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Arrow, ButtonAnchor, ButtonLink, EvidenceBadge } from "@/components/ui";
import { CV_PDF } from "@/config/site";
import { home, lab } from "./home-model";

function Tile({ className = "", children, label, tone = "surface" }: { className?: string; children: ReactNode; label: string; tone?: "surface" | "inverse" | "soft" | "technical" }) {
  const tones = {
    surface: "border border-border bg-surface",
    inverse: "bg-surface-inverse text-inverse-foreground",
    soft: "border border-primary/25 bg-primary-soft",
    technical: "surface-technical border border-border",
  } as const;
  return (
    <section aria-label={label} className={`spotlight flex min-w-0 flex-col rounded-lg p-5 sm:p-6 ${tones[tone]} ${className}`}>
      {children}
    </section>
  );
}

const Eyebrow = ({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) => (
  <p className={`font-mono text-[0.6875rem] uppercase tracking-[var(--tracking-label)] ${inverse ? "text-accent-inverse" : "text-muted-foreground"}`}>{children}</p>
);

function LabTile({ id, className }: { id: "react" | "angular"; className: string }) {
  const l = lab(id);
  return (
    <Tile label={`Laboratorio ${l.meta.label}`} className={`relative overflow-hidden ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: `var(--brand-${id})` }} />
      <div className="flex items-center justify-between gap-2">
        <Eyebrow>
          {l.meta.label} {l.meta.version} · {id === "react" ? "Especialidad" : "Experiencia complementaria"}
        </Eyebrow>
        <span className="font-mono text-[0.6875rem] text-subtle-foreground">{l.relation}</span>
      </div>
      <h3 className="mt-3 text-xl font-semibold text-foreground">{l.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{l.focus}</p>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {l.demonstrates.map((d) => (
          <li key={d} className="rounded-sm bg-surface-2 px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
            {d}
          </li>
        ))}
      </ul>
      <Link href={`/lab/${id}`} className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-foreground">
        <span className="link-draw">Abrir laboratorio</span> <Arrow />
      </Link>
    </Tile>
  );
}

/**
 * Modern Bento: rejilla de 12 columnas con teselas de proporción según importancia
 * (identidad 8×2, especialidades 6, proyectos 4…). En móvil, una columna en el mismo orden.
 */
export default function BentoHome() {
  const { profile, current, featured, professionalProjects, timeline, email, phone } = home;
  const rest = professionalProjects.filter((p) => p.id !== featured.id);
  return (
    <div className="container-pf py-8 sm:py-10" data-component="BentoHome · components/home/compositions/BentoHome.tsx">
      <h1 className="sr-only">{profile.name} — {profile.headline}</h1>
      <div className="grid gap-3 md:grid-cols-6 lg:grid-cols-12">
        <Tile label="Identidad" tone="inverse" className="md:col-span-6 lg:col-span-8 lg:row-span-2">
          <Eyebrow inverse>{profile.location} · {profile.roles[0]}</Eyebrow>
          <p className="mt-6 font-display text-5xl italic leading-none sm:text-6xl lg:text-7xl">Aimar Bayona</p>
          <p className="mt-4 max-w-xl text-lg leading-snug opacity-90">{profile.headline}</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-75">{profile.positioning}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-8">
            <ButtonLink href="/projects" className="!bg-background !text-foreground">
              Proyectos <Arrow />
            </ButtonLink>
            <ButtonLink href="/cv" variant="outline" className="!border-[color-mix(in_srgb,var(--color-text-inverse)_35%,transparent)] !text-inverse-foreground">
              CV
            </ButtonLink>
          </div>
        </Tile>

        <Tile label="Rol actual" tone="soft" className="md:col-span-3 lg:col-span-4">
          <Eyebrow>Rol actual · {current.period.label}</Eyebrow>
          <p className="mt-3 text-lg font-semibold leading-snug text-foreground">{current.role}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {current.company} — {current.context}
          </p>
          <EvidenceBadge level={current.evidence} className="mt-auto self-start pt-4" />
        </Tile>

        <Tile label="Contacto" className="md:col-span-3 lg:col-span-4">
          <Eyebrow>Contacto</Eyebrow>
          <ul className="mt-3 grid gap-1.5 text-sm">
            {[email, phone].map((c) =>
              c ? (
                <li key={c.kind}>
                  <a href={c.href!} className="inline-flex min-h-6 items-center break-all text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
                    {c.label}
                  </a>
                </li>
              ) : null,
            )}
          </ul>
          <ButtonAnchor href={CV_PDF.href} download={CV_PDF.fileName} variant="outline" className="mt-auto self-start">
            Descargar CV
          </ButtonAnchor>
        </Tile>

        <LabTile id="react" className="md:col-span-6 lg:col-span-7" />
        <LabTile id="angular" className="md:col-span-6 lg:col-span-5" />

        <Tile label="Proyecto destacado" tone="technical" className="md:col-span-6 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <Eyebrow>Proyecto destacado</Eyebrow>
            <EvidenceBadge level={featured.evidence} />
          </div>
          <h3 className="mt-3 text-2xl font-semibold text-foreground">{featured.name}</h3>
          <p className="mt-2 max-w-2xl text-muted-foreground">{featured.problem}</p>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {featured.stack.map((s) => (
              <li key={s} className="rounded-sm border border-border bg-surface px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">
                {s}
              </li>
            ))}
          </ul>
          <Link href={`/projects/${featured.id}`} className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-foreground">
            <span className="link-draw">Ficha completa</span> <Arrow />
          </Link>
        </Tile>

        <Tile label="Trayectoria" className="md:col-span-6 lg:col-span-4 lg:row-span-2">
          <Eyebrow>Trayectoria</Eyebrow>
          <ol className="mt-4 grid gap-4 border-l border-border pl-4">
            {timeline.map((e) => (
              <li key={e.id}>
                <p className="font-mono text-[0.6875rem] text-muted-foreground">{e.period.label}</p>
                <p className="text-sm font-semibold text-foreground">{e.role}</p>
                <p className="text-sm text-muted-foreground">{e.company}</p>
              </li>
            ))}
          </ol>
          <Link href="/#experiencia" className="mt-auto pt-5 text-sm text-foreground underline decoration-border-strong underline-offset-4">
            Detalle de cada rol
          </Link>
        </Tile>

        {rest.map((p) => (
          <Tile key={p.id} label={p.name} className="md:col-span-3 lg:col-span-4">
            <EvidenceBadge level={p.evidence} className="self-start" />
            <h3 className="mt-3 font-semibold text-foreground">{p.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
            <Link href={`/projects/${p.id}`} className="mt-auto inline-flex items-center gap-2 pt-4 text-sm text-foreground">
              <span className="link-draw">Ver ficha</span> <Arrow />
            </Link>
          </Tile>
        ))}

        <Tile label="Sistema" tone="technical" className="md:col-span-6 lg:col-span-12">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <Eyebrow>Este sitio</Eyebrow>
              <p className="mt-2 max-w-3xl text-foreground">
                Host Next.js con cuatro microfrontends (React, Angular, Vue, Svelte) en iframes, un contrato postMessage tipado y tokens compartidos. Su
                estado, eventos y contratos se inspeccionan en vivo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/lab/monitor">Abrir el monitor</ButtonLink>
              <ButtonLink href="/lab" variant="outline">
                Vue y Svelte
              </ButtonLink>
            </div>
          </div>
        </Tile>
      </div>
    </div>
  );
}
