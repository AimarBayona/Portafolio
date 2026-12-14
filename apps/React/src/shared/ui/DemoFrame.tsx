import type { ReactNode } from "react";
import { CodeViewer, type SourceFile } from "./CodeViewer";

export type Decision = {
  problem: string;
  decision: string;
  tradeoffs: string[];
};

/**
 * Plantilla común de cada demo: Preview (ejecutable), Inspector (estado observable),
 * Implementación (código real importado con `?raw`) y una nota de decisión técnica.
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
        <h2 id={`${id}-title`} className="text-xl font-semibold text-foreground">
          {title}
        </h2>
        <div className="mt-1 max-w-3xl text-sm text-muted-foreground">{summary}</div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 rounded-lg border border-border bg-surface p-4 sm:p-5" style={{ borderTop: "2px solid var(--color-brand)" }}>
          <p className="pf-eyebrow mb-3">Preview</p>
          {preview}
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-surface-2 p-3 sm:p-4">
          <p className="pf-eyebrow mb-3">Inspector</p>
          <div className="grid gap-3">{inspector}</div>
        </div>
      </div>

      <dl className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="pf-eyebrow">Problema</dt>
          <dd className="mt-1 text-foreground">{decision.problem}</dd>
        </div>
        <div>
          <dt className="pf-eyebrow">Decisión técnica</dt>
          <dd className="mt-1 text-foreground">{decision.decision}</dd>
        </div>
        <div>
          <dt className="pf-eyebrow">Trade-offs</dt>
          <dd className="mt-1 text-foreground">
            <ul className="grid gap-1">
              {decision.tradeoffs.map((t) => (
                <li key={t}>− {t}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>

      <details className="rounded-lg border border-border bg-surface p-3 sm:p-4">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          Implementación <span className="font-normal text-muted-foreground">· {sources.length} archivo{sources.length === 1 ? "" : "s"} del código fuente real</span>
        </summary>
        <div className="mt-3">
          <CodeViewer files={sources} label={`Implementación: ${title}`} />
        </div>
      </details>
    </section>
  );
}

/** Cabecera de sección: eyebrow + título + entradilla. */
export function SectionHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header>
      <p className="pf-eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
      {children ? <div className="mt-3 max-w-3xl text-[0.9375rem] text-muted-foreground">{children}</div> : null}
    </header>
  );
}
