import Link from "next/link";
import type { ReactNode } from "react";
import { Scramble } from "./scramble-text";

type Crumb = { href?: string; label: string };

/** Cabecera de página interior: migas, eyebrow, título editorial e introducción. */
export function PageHeader({
  crumbs,
  eyebrow,
  title,
  intro,
  aside,
  className = "",
}: {
  crumbs: Crumb[];
  eyebrow: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`grid gap-8 lg:grid-cols-12 lg:items-end ${className}`}>
      <div className="lg:col-span-8">
        <nav aria-label="Ruta de navegación" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-2">
                {i > 0 ? <span aria-hidden="true">/</span> : null}
                {c.href ? (
                  <Link href={c.href} className="rounded-sm hover:text-foreground">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-foreground">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <p className="eyebrow mt-8">{eyebrow}</p>
        <h1 className="mt-3 text-[length:var(--text-display)] font-semibold leading-[var(--leading-tight)] tracking-[var(--tracking-tight)] text-foreground">
          <Scramble delay={120}>{title}</Scramble>
        </h1>
        {intro ? <div className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</div> : null}
      </div>
      {aside ? <div className="lg:col-span-4">{aside}</div> : null}
    </header>
  );
}

/** Capítulo numerado de una narrativa (proyectos, dominios). */
export function Chapter({ id, index, title, children, className = "" }: { id: string; index: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className={`scroll-mt-24 border-t border-border pt-8 ${className}`}>
      <div className="grid gap-5 md:grid-cols-12 md:gap-8">
        <h2 id={`${id}-t`} className="flex items-baseline gap-3 md:col-span-4">
          <span className="font-mono text-xs text-subtle-foreground">{index}</span>
          <Scramble trigger="view" duration={650} className="text-xl font-semibold leading-snug text-foreground">{title}</Scramble>
        </h2>
        <div className="min-w-0 md:col-span-8">{children}</div>
      </div>
    </section>
  );
}

/** Ausencia declarada: lo que no consta en las fuentes se dice, no se rellena. */
export function NotDocumented({ children = "No consta en las fuentes documentales." }: { children?: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-md border border-dashed border-border-strong px-3 py-2 text-sm text-muted-foreground">
      <span aria-hidden="true" className="font-mono text-xs">∅</span>
      {children}
    </p>
  );
}

/** Tooltip informativo accesible: visible con hover y foco; el texto es su descripción. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="tooltip-host relative inline-flex">
      <button type="button" className="inline-grid size-5 place-items-center rounded-full border border-border-strong font-mono text-[0.625rem] text-muted-foreground hover:text-foreground" aria-label={label}>
        i
      </button>
      <span role="tooltip" className="tooltip pointer-events-none absolute bottom-full left-1/2 z-[var(--z-raised)] mb-2 w-60 -translate-x-1/2 rounded-md bg-surface-inverse px-3 py-2 text-xs leading-relaxed text-inverse-foreground shadow-lg">
        {children}
      </span>
    </span>
  );
}
