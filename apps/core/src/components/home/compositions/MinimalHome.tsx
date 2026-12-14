"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CV_PDF } from "@/config/site";
import { home } from "./home-model";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-4 border-t border-border pt-8 sm:grid-cols-[9rem_1fr] sm:gap-8">
      <h2 className="font-mono text-xs uppercase tracking-[var(--tracking-label)] text-muted-foreground">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/**
 * Clean Minimal: una columna de lectura, tipografía como único recurso visual y enlaces de
 * texto. Muestra menos a propósito: cada bloque remite a su página de detalle.
 */
export default function MinimalHome() {
  const { profile, timeline, complementary, professionalProjects, demoProjects, labs, email } = home;
  return (
    <div className="mx-auto w-full max-w-[44rem] px-[var(--container-pad)] py-[var(--space-section)]" data-component="MinimalHome · components/home/compositions/MinimalHome.tsx">
      <header>
        <h1 className="text-display font-semibold text-foreground">Aimar Bayona</h1>
        <p className="mt-6 text-xl leading-relaxed text-muted-foreground">
          {profile.headline}. {profile.positioning}
        </p>
      </header>

      <div className="mt-[var(--space-section)] grid gap-10">
        <Block title="Proyectos">
          <ul className="grid gap-5">
            {[...professionalProjects, ...demoProjects].map((p) => (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="group/m block">
                  <span className="text-lg font-medium text-foreground underline decoration-transparent underline-offset-4 transition-colors group-hover/m:decoration-foreground">
                    {p.name}
                  </span>
                  <span className="block text-muted-foreground">
                    {p.tagline}
                    {p.kind === "portfolio" ? " · demostración" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Trayectoria">
          <ul className="grid gap-4">
            {[...timeline, ...complementary].map((e) => (
              <li key={e.id} className="grid gap-0.5">
                <span className="text-foreground">
                  {e.role}, {e.company}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{e.period.label}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Laboratorio">
          <p className="leading-relaxed text-foreground">
            {labs.map((l, i) => (
              <span key={l.frameId}>
                <Link href={`/lab/${l.frameId}`} className="underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
                  {l.meta.label}
                </Link>
                <span className="text-muted-foreground"> — {l.title.toLowerCase()}</span>
                {i < labs.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        </Block>

        <Block title="Contacto">
          <p className="leading-relaxed text-foreground">
            {email ? (
              <a href={email.href!} className="underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
                {email.label}
              </a>
            ) : null}
            <br />
            <a href={CV_PDF.href} download={CV_PDF.fileName} className="underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
              CV en PDF
            </a>
            <span className="text-muted-foreground"> · {profile.location}</span>
          </p>
        </Block>
      </div>
    </div>
  );
}
