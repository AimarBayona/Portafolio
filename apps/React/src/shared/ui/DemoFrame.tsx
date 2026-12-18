import type { ReactNode } from "react";
import { CodeViewer, type SourceFile } from "./CodeViewer";

export type Decision = {
  problem: string;
  decision: string;
  tradeoffs: string[];
};

/**
 * Plantilla común de cada demo (una por página: su título es el h1): Demo (ejecutable), Estado (observable en vivo), la decisión
 * técnica en una línea y, plegados, el contexto y el código real importado con `?raw`.
 */
export function DemoFrame({
  id,
  title,
  summary,
  preview,
  inspector,
  sources,
  decision,
}: {
  id: string;
  title: string;
  summary: ReactNode;
  preview: ReactNode;
  inspector: ReactNode;
  sources: SourceFile[];
  decision: Decision;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-4">
      <header>
        <h1 id={`${id}-title`} data-page-title tabIndex={-1} className="text-2xl font-semibold leading-tight text-foreground outline-none sm:text-3xl">
          {title}
        </h1>
        <div className="mt-1 max-w-3xl text-sm text-muted-foreground">{summary}</div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 rounded-lg border border-border bg-surface p-4 sm:p-5" style={{ borderTop: "2px solid var(--color-brand)" }}>
          <p className="pf-eyebrow mb-3">Demo</p>
          {preview}
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-surface-2 p-3 sm:p-4">
          <p className="pf-eyebrow mb-3">Estado en vivo</p>
          <div className="grid gap-3">{inspector}</div>
        </div>
      </div>

      <p className="max-w-4xl border-l-2 border-[var(--color-brand)] pl-3 text-sm text-foreground">
        <span className="font-semibold">Decisión · </span>
        {decision.decision}
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        <details className="rounded-lg border border-border bg-surface p-3 sm:p-4">
          <summary className="cursor-pointer text-sm font-medium text-foreground">Contexto y trade-offs</summary>
          <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <p className="text-foreground">{decision.problem}</p>
            <ul className="grid gap-1">
              {decision.tradeoffs.map((t) => (
                <li key={t}>− {t}</li>
              ))}
            </ul>
          </div>
        </details>
        <details className="rounded-lg border border-border bg-surface p-3 sm:p-4 sm:[&[open]]:col-span-2">
          <summary className="cursor-pointer text-sm font-medium text-foreground">
            Código fuente <span className="font-normal text-muted-foreground">· {sources.length} archivo{sources.length === 1 ? "" : "s"}</span>
          </summary>
          <div className="mt-3">
            <CodeViewer files={sources} label={`Código fuente: ${title}`} />
          </div>
        </details>
      </div>
    </section>
  );
}

/** Cabecera de sección: eyebrow + título + entradilla. */
export function SectionHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header>
      <p className="pf-eyebrow">{eyebrow}</p>
      <h1 data-page-title tabIndex={-1} className="mt-2 text-2xl font-semibold text-foreground outline-none sm:text-3xl">
        {title}
      </h1>
      {children ? <div className="mt-3 max-w-3xl text-[0.9375rem] text-muted-foreground">{children}</div> : null}
    </header>
  );
}
