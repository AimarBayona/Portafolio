import type { ReactNode } from "react";
import { CodeViewer, type SourceFile } from "./CodeViewer";

export type Decision = {
  problem: string;
  decision: string;
  tradeoffs: string[];
};

/**
 * Plantilla común de cada demo (una por página: su título es el h1). Un banco de trabajo:
 * la demo ejecutable con su barra, el estado en vivo al lado (fijo al hacer scroll en
 * pantallas anchas), la decisión técnica como registro (problema, decisión, costes) y el código
 * real importado con `?raw`.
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
    <section aria-labelledby={`${id}-title`} className="grid gap-5">
      <header className="grid gap-2">
        <h1 id={`${id}-title`} data-page-title tabIndex={-1} className="text-2xl font-semibold leading-tight tracking-tight text-foreground outline-none sm:text-[2rem]">
          {title}
        </h1>
        <div className="max-w-3xl text-[0.9375rem] text-muted-foreground">{summary}</div>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(19rem,2fr)]">
        <div data-tour="demo-preview" className="lab-card min-w-0 overflow-hidden">
          <div className="flex h-10 items-center gap-2 border-b border-border bg-surface-2/60 px-4">
            <span aria-hidden="true" className="size-2 rounded-full bg-[var(--color-brand)]" />
            <span className="lab-eyebrow">Demo</span>
            <span className="ml-auto text-xs text-subtle-foreground">interactiva</span>
          </div>
          <div className="p-4 sm:p-5">{preview}</div>
        </div>
        <aside data-tour="demo-inspector" aria-label="Estado en vivo" className="lab-card min-w-0 overflow-hidden xl:sticky xl:top-[calc(var(--lab-topbar)+1rem)]">
          <div className="flex h-10 items-center gap-2 border-b border-border bg-surface-2/60 px-4">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            <span className="lab-eyebrow">Estado en vivo</span>
          </div>
          <div tabIndex={0} role="group" aria-label="Paneles del estado en vivo" className="grid gap-3 p-3 focus-visible:outline-2 sm:p-4 xl:max-h-[calc(100dvh-var(--lab-topbar)-6rem)] xl:overflow-y-auto">
            {inspector}
          </div>
        </aside>
      </div>

      <div data-tour="demo-decision" className="lab-card grid gap-4 p-4 sm:p-5 lg:grid-cols-3">
        <div className="grid content-start gap-1">
          <p className="lab-eyebrow">Problema</p>
          <p className="text-sm text-foreground">{decision.problem}</p>
        </div>
        <div className="grid content-start gap-1 lg:border-l lg:border-border lg:pl-4">
          <p className="lab-eyebrow text-[var(--color-brand-ink)]">Decisión</p>
          <p className="text-sm font-medium text-foreground">{decision.decision}</p>
        </div>
        <div className="grid content-start gap-1 lg:border-l lg:border-border lg:pl-4">
          <p className="lab-eyebrow">Costes y límites</p>
          <ul className="grid gap-1 text-sm text-muted-foreground">
            {decision.tradeoffs.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden="true">−</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <details data-tour="demo-source" className="lab-card group p-0">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-foreground focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="font-mono text-xs text-subtle-foreground transition-transform group-open:rotate-90">
            ›
          </span>
          Código fuente
          <span className="font-normal text-muted-foreground">
            · {sources.length} archivo{sources.length === 1 ? "" : "s"} · el que se está ejecutando
          </span>
        </summary>
        <div className="border-t border-border p-3 sm:p-4">
          <CodeViewer files={sources} label={`Código fuente: ${title}`} />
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
      <h1 data-page-title tabIndex={-1} className="mt-2 text-2xl font-semibold text-foreground outline-none sm:text-3xl">
        {title}
      </h1>
      {children ? <div className="mt-3 max-w-3xl text-[0.9375rem] text-muted-foreground">{children}</div> : null}
    </header>
  );
}
