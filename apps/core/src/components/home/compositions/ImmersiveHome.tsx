"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Arrow, ButtonAnchor, ButtonLink } from "@/components/ui";
import { CV_PDF } from "@/config/site";
import { home, lab } from "./home-model";

const CHAPTERS = [
  { id: "ch-identidad", label: "Identidad" },
  { id: "ch-trayectoria", label: "Trayectoria" },
  { id: "ch-proyecto", label: "Proyecto" },
  { id: "ch-react", label: "React" },
  { id: "ch-angular", label: "Angular" },
  { id: "ch-sistema", label: "Sistema" },
  { id: "ch-contacto", label: "Contacto" },
] as const;

function Chapter({ id, n, children, tone = "plain" }: { id: string; n: number; children: ReactNode; tone?: "plain" | "inverse" | "technical" }) {
  const tones = { plain: "", inverse: "bg-surface-inverse text-inverse-foreground", technical: "surface-technical" } as const;
  return (
    <section id={id} aria-label={CHAPTERS[n - 1]!.label} className={`immersive-chapter relative grid min-h-[100svh] content-center ${tones[tone]}`}>
      <div className="immersive-reveal container-pf py-24">
        <p className="font-mono text-xs uppercase tracking-[var(--tracking-label)] opacity-70">
          {String(n).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")} — {CHAPTERS[n - 1]!.label}
        </p>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

/** Índice de capítulos (lateral): el activo se detecta con un IntersectionObserver. */
function ChapterIndex() {
  const [active, setActive] = useState<string>(CHAPTERS[0].id);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    CHAPTERS.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-label="Capítulos" className="no-print fixed right-3 top-1/2 z-[var(--z-raised)] hidden -translate-y-1/2 md:block">
      <ol className="grid gap-2">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`} aria-current={active === c.id ? "location" : undefined} className="group/ch flex items-center justify-end gap-2 py-1" title={c.label}>
              <span className="text-xs text-muted-foreground opacity-0 transition-opacity group-hover/ch:opacity-100 group-focus-visible/ch:opacity-100">{c.label}</span>
              <span aria-hidden="true" className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${active === c.id ? "w-6 bg-primary-ink" : "w-2 bg-border-strong"}`} />
              <span className="sr-only">{c.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function LabChapter({ id, n }: { id: "react" | "angular"; n: number }) {
  const l = lab(id);
  return (
    <Chapter id={`ch-${id}`} n={n}>
      <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="font-display text-6xl italic leading-none sm:text-8xl" style={{ color: `var(--brand-${id}-ink)` }}>
            {l.meta.label}
          </p>
          <h2 className="mt-6 text-3xl font-semibold text-foreground sm:text-[length:var(--text-3xl)]">{l.title}</h2>
          <p className="mt-3 max-w-xl text-lg text-muted-foreground">{l.focus}</p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">{l.careerRelation.note}</p>
        </div>
        <div className="lg:col-span-5">
          <ul className="grid gap-2">
            {l.demonstrates.map((d) => (
              <li key={d} className="border-b border-border pb-2 font-mono text-sm text-foreground">
                {d}
              </li>
            ))}
          </ul>
          <ButtonLink href={`/lab/${id}`} className="mt-6">
            Abrir laboratorio <Arrow />
          </ButtonLink>
        </div>
      </div>
    </Chapter>
  );
}

/**
 * Immersive: un capítulo por pantalla (scroll-snap por proximidad), índice lateral y
 * entrada de cada capítulo ligada al scroll (animation-timeline: view(), mejora progresiva;
 * sin soporte o con movimiento reducido, el contenido está visible de inicio).
 */
export default function ImmersiveHome() {
  const { profile, current, timeline, featured, email } = home;
  return (
    <div className="immersive-home" data-component="ImmersiveHome · components/home/compositions/ImmersiveHome.tsx">
      <ChapterIndex />
      <Chapter id="ch-identidad" n={1} tone="inverse">
        <h1 className="text-hero font-semibold">Aimar Bayona</h1>
        <p className="mt-8 max-w-3xl text-2xl leading-snug opacity-90">{profile.headline}</p>
        <p className="mt-4 max-w-2xl opacity-70">{profile.positioning}</p>
      </Chapter>

      <Chapter id="ch-trayectoria" n={2}>
        <h2 className="max-w-4xl text-display font-semibold text-foreground">{current.role}</h2>
        <p className="mt-4 text-xl text-muted-foreground">
          {current.company} · {current.context} · {current.period.label}
        </p>
        <ol className="mt-12 grid gap-6 sm:grid-cols-3">
          {timeline.map((e) => (
            <li key={e.id} className="border-t-2 border-foreground pt-3">
              <p className="font-mono text-xs text-muted-foreground">{e.period.label}</p>
              <p className="mt-1 font-semibold text-foreground">{e.role}</p>
              <p className="text-sm text-muted-foreground">{e.company}</p>
            </li>
          ))}
        </ol>
      </Chapter>

      <Chapter id="ch-proyecto" n={3} tone="technical">
        <p className="eyebrow">Proyecto destacado</p>
        <h2 className="mt-3 max-w-4xl text-display font-semibold text-foreground">{featured.name}</h2>
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="eyebrow">Problema</h3>
            <p className="mt-2 text-lg text-foreground">{featured.problem}</p>
          </div>
          <div>
            <h3 className="eyebrow">Solución</h3>
            <p className="mt-2 text-lg text-foreground">{featured.solution}</p>
          </div>
        </div>
        <Link href={`/projects/${featured.id}`} className="mt-10 inline-flex items-center gap-2 text-foreground">
          <span className="link-draw">Ficha completa</span> <Arrow />
        </Link>
      </Chapter>

      <LabChapter id="react" n={4} />
      <LabChapter id="angular" n={5} />

      <Chapter id="ch-sistema" n={6} tone="technical">
        <h2 className="max-w-4xl text-display font-semibold text-foreground">Cinco aplicaciones, un contrato.</h2>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Next.js orquesta React, Angular, Vue y Svelte en iframes aislados. Handshake, latido, validación de origin y esquema, y tema propagado en cada
          mensaje THEME. Todo se puede observar en el monitor del ecosistema.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <ButtonLink href="/lab/monitor">Abrir el monitor</ButtonLink>
          <ButtonLink href="/architecture" variant="outline">
            ADRs
          </ButtonLink>
        </div>
      </Chapter>

      <Chapter id="ch-contacto" n={7} tone="inverse">
        <h2 className="text-display font-semibold">Contacto</h2>
        <p className="mt-6 text-2xl">
          {email ? (
            <a href={email.href!} className="underline decoration-[color-mix(in_srgb,var(--color-text-inverse)_40%,transparent)] underline-offset-8">
              {email.label}
            </a>
          ) : null}
        </p>
        <ButtonAnchor href={CV_PDF.href} download={CV_PDF.fileName} className="mt-8 !bg-background !text-foreground">
          Descargar CV
        </ButtonAnchor>
      </Chapter>
    </div>
  );
}
