import type { ReactNode } from "react";
import { Scramble } from "./scramble-text";

type SectionProps = {
  id?: string;
  index?: string;
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
};

/**
 * Sección editorial: índice + eyebrow en columna estrecha, contenido en columna amplia
 * (composición asimétrica a partir de lg; apilada en móvil).
 */
export function Section({ id, index, eyebrow, title, intro, children, className = "", aside }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={`border-t border-border py-[var(--space-section)] ${className}`}>
      <div className="container-pf">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <header className="lg:col-span-4">
            <p className="eyebrow flex items-center gap-3">
              {index ? <span className="text-foreground">{index}</span> : null}
              <span aria-hidden="true" className="h-px w-8 bg-border-strong" />
              {eyebrow}
            </p>
            <h2 id={headingId} className="mt-4 text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]">
              <Scramble trigger="view" duration={800}>{title}</Scramble>
            </h2>
            {intro ? <div className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{intro}</div> : null}
            {aside ? <div className="mt-6">{aside}</div> : null}
          </header>
          <div className="min-w-0 lg:col-span-8">{children}</div>
        </div>
      </div>
    </section>
  );
}
