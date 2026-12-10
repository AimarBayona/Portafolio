"use client";

import { useState, type ComponentProps } from "react";
import type { LifecycleStage, MapEvidence } from "@portfolio/content";
import { FullStackExplorer } from "./FullStackExplorer";

type Props = {
  stages: LifecycleStage[];
  explorer: Omit<ComponentProps<typeof FullStackExplorer>, "highlight" | "highlightLabel">;
};

const EV_COLOR: Record<MapEvidence, string> = {
  professional: "var(--color-evidence-professional)",
  complementary: "var(--color-evidence-complementary)",
  skill: "var(--color-evidence-skill)",
  demo: "var(--color-evidence-demo)",
  reference: "var(--color-text-subtle)",
};

/**
 * Ciclo de vida de una tarea (seis etapas) unido al mapa de ejecución: elegir una etapa
 * ilumina en el mapa los componentes que intervienen. Es una vista para explorar el
 * perfil, no un ejercicio: no hay nada que resolver ni decidir.
 */
export function TaskLifecycle({ stages, explorer }: Props) {
  const [active, setActive] = useState(0);
  const stage = stages[active]!;
  const labels = explorer.evidenceLabels;

  return (
    <div className="grid gap-10">
      {/* Etapas: una fila conectada en escritorio; lista vertical en móvil. */}
      <div>
        <ol aria-label="Etapas del ciclo de vida" className="relative grid gap-2 md:grid-cols-6 md:gap-0">
          <span aria-hidden="true" className="pointer-events-none absolute left-[8.33%] right-[8.33%] top-[1.375rem] hidden h-px bg-border-strong md:block" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[8.33%] top-[1.375rem] hidden h-px bg-primary-ink transition-[width] duration-500 ease-emphasized md:block"
            style={{ width: `${(active / (stages.length - 1)) * 83.33}%` }}
          />
          {stages.map((s, i) => {
            const on = i === active;
            const done = i < active;
            return (
              <li key={s.id} className="relative">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-controls="lifecycle-panel"
                  onClick={() => setActive(i)}
                  className={`group/st flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-[border-color,background-color] duration-200 md:flex-col md:items-center md:gap-2 md:border-transparent md:bg-transparent md:p-2 md:text-center ${
                    on ? "border-primary-ink bg-primary-soft" : "border-border bg-surface hover:border-border-strong"
                  }`}
                >
                  <span
                    className={`relative z-[1] grid size-11 shrink-0 place-items-center rounded-full border font-mono text-xs transition-[background-color,border-color,color,transform] duration-300 ${
                      on
                        ? "scale-110 border-primary-ink bg-primary text-primary-foreground"
                        : done
                          ? "border-primary-ink bg-background text-primary-ink"
                          : "border-border-strong bg-background text-muted-foreground group-hover/st:border-text"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-semibold leading-snug ${on ? "text-foreground" : "text-muted-foreground group-hover/st:text-foreground"}`}>{s.title}</span>
                    <span className="mt-0.5 block font-mono text-[0.6875rem] text-muted-foreground">{s.tools}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Detalle de la etapa */}
      <div id="lifecycle-panel" aria-live="polite" className="surface-elevated rounded-xl">
        <div key={stage.id} className="pf-enter grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow">
              Etapa {String(active + 1).padStart(2, "0")} · {stage.tools}
            </p>
            <h3 className="mt-2 text-2xl font-semibold leading-tight text-foreground">{stage.title}</h3>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-foreground">{stage.summary}</p>
            <p className="mt-5 flex items-start gap-3 rounded-md border border-border bg-background/60 p-3 text-sm text-foreground">
              <span aria-hidden="true" className="font-mono text-primary-ink">→</span>
              <span>
                <span className="eyebrow block">Entrega a la siguiente etapa</span>
                <span className="mt-1 block">{stage.output}</span>
              </span>
            </p>
          </div>

          <div className="grid content-start gap-6 lg:col-span-7">
            <div>
              <p className="eyebrow">Tecnologías y respaldo</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {stage.tech.map((t) => (
                  <li
                    key={t.name}
                    title={labels[t.evidence]}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-foreground ${t.evidence === "reference" ? "border-dashed border-border-strong" : "border-border bg-surface"}`}
                  >
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ background: EV_COLOR[t.evidence] }} />
                    {t.name}
                    <span className="sr-only"> ({labels[t.evidence]})</span>
                  </li>
                ))}
              </ul>
            </div>

            {stage.cv.length ? (
              <div>
                <p className="eyebrow">En el CV</p>
                <ul className="mt-2 grid gap-2">
                  {stage.cv.map((line) => (
                    <li key={line} className="border-l-2 border-primary-ink pl-3 text-sm leading-relaxed text-foreground">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {stage.reference.length ? (
              <div>
                <p className="eyebrow">Práctica de referencia · el CV no la detalla</p>
                <ul className="mt-2 grid gap-1.5">
                  {stage.reference.map((r) => (
                    <li key={r} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                      <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full border border-dashed border-current" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-3 sm:px-8">
          <p className="text-xs text-muted-foreground">
            {stage.nodes.length} componentes de esta etapa resaltados en el mapa de ejecución.
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={active === 0} onClick={() => setActive((a) => a - 1)} className="inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-foreground hover:bg-surface-2 disabled:opacity-40">
              ‹ Anterior
            </button>
            <button type="button" disabled={active === stages.length - 1} onClick={() => setActive((a) => a + 1)} className="inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-foreground hover:bg-surface-2 disabled:opacity-40">
              Siguiente ›
            </button>
          </div>
        </div>
      </div>

      <div id="arquitectura-full-stack" className="scroll-mt-24">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-semibold text-foreground">Recorrido de ejecución: qué capas toca una tarea</h3>
          <p className="text-sm text-muted-foreground">Resaltado: {stage.title.toLowerCase()}</p>
        </div>
        <FullStackExplorer {...explorer} highlight={stage.nodes} highlightLabel={stage.title} />
      </div>
    </div>
  );
}
