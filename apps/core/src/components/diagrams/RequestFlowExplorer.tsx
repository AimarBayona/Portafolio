"use client";

import type { RequestFlow } from "@portfolio/content";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

type Props = {
  flows: RequestFlow[];
  /** Etiquetas de evidencia resueltas en el servidor (evita importar el modelo en cliente). */
  evidenceLabels: Record<string, string>;
  /** Recorrido inicial (p. ej. el del proyecto que lo muestra). */
  initialFlow?: string;
  /** Oculta las pestañas cuando se muestra un único recorrido. */
  single?: boolean;
};

/**
 * Diagrama explorable del recorrido de una petición: pestañas por contexto, pasos
 * seleccionables (flechas ← → / ↑ ↓) y reproducción automática paso a paso.
 * El "paquete" avanza con transform (sin layout); con reduced-motion el avance es instantáneo.
 */
export function RequestFlowExplorer({ flows, evidenceLabels, initialFlow, single = false }: Props) {
  const baseId = useId();
  const [flowId, setFlowId] = useState(initialFlow ?? flows[0]!.id);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const flow = flows.find((f) => f.id === flowId) ?? flows[0]!;
  const step = flow.steps[active] ?? flow.steps[0]!;
  const last = flow.steps.length - 1;

  // Reproducción: avanza un paso cada 1,6 s y se detiene al final.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setActive((i) => {
        if (i >= last) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1600);
    return () => window.clearInterval(id);
  }, [playing, last]);

  const selectFlow = (id: string) => {
    setFlowId(id);
    setActive(0);
    setPlaying(false);
  };

  const onStepKey = (e: KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    const clamped = Math.max(0, Math.min(last, next));
    setActive(clamped);
    setPlaying(false);
    stepRefs.current[clamped]?.focus();
  };

  const panelId = `${baseId}-panel`;
  const progress = last > 0 ? active / last : 1;

  return (
    <div className="rounded-lg border border-border bg-surface">
      {!single && flows.length > 1 ? (
        <div role="tablist" aria-label="Contexto del recorrido" className="flex gap-1 overflow-x-auto border-b border-border p-2">
          {flows.map((f) => {
            const selected = f.id === flow.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectFlow(f.id)}
                className={`min-h-10 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-150 ${selected ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"}`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{flow.context}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (active >= last) setActive(0);
                setPlaying((p) => !p);
              }}
              aria-pressed={playing}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border-strong px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-2"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9-5.5z" />}
              </svg>
              {playing ? "Pausar" : "Recorrer petición"}
            </button>
          </div>
        </div>

        {/* Cadena de capas: vertical en móvil, horizontal desde md. */}
        <div className="relative mt-6">
          <div aria-hidden="true" className="absolute left-[1.0625rem] top-4 bottom-4 w-px bg-border-strong md:inset-x-6 md:top-[1.0625rem] md:bottom-auto md:h-px md:w-auto" />
          <div
            aria-hidden="true"
            className="absolute left-[1.0625rem] top-4 bottom-4 w-px origin-top bg-primary-ink transition-transform duration-500 ease-emphasized md:hidden"
            style={{ transform: `scaleY(${progress})` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-6 top-[1.0625rem] hidden h-px origin-left bg-primary-ink transition-transform duration-500 ease-emphasized md:block"
            style={{ transform: `scaleX(${progress})` }}
          />
          <ol
            aria-label={`Capas del recorrido: ${flow.label}`}
            className="relative grid gap-3 md:grid-cols-[repeat(var(--steps),minmax(0,1fr))] md:gap-2"
            style={{ ["--steps" as string]: flow.steps.length }}
          >
              {flow.steps.map((s, i) => {
                const isActive = i === active;
                const done = i < active;
                return (
                  <li key={s.id} className="min-w-0">
                    <button
                      ref={(el) => {
                        stepRefs.current[i] = el;
                      }}
                      type="button"
                      aria-current={isActive ? "step" : undefined}
                      aria-controls={panelId}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        setActive(i);
                        setPlaying(false);
                      }}
                      onKeyDown={(e) => onStepKey(e, i)}
                      className="group/step flex w-full items-center gap-3 rounded-md text-left md:flex-col md:items-center md:text-center"
                    >
                      <span
                        className={`relative z-10 grid size-[2.125rem] shrink-0 place-items-center rounded-full border font-mono text-xs transition-[background-color,border-color,color,transform] duration-200 ${
                          isActive
                            ? "scale-110 border-primary-ink bg-primary text-primary-foreground"
                            : done
                              ? "border-primary-ink bg-primary-soft text-foreground"
                              : "border-border-strong bg-surface text-muted-foreground group-hover/step:border-foreground"
                        }`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">{s.layer}</span>
                        <span className={`block text-sm font-semibold ${isActive ? "text-foreground" : "text-muted-foreground group-hover/step:text-foreground"}`}>{s.title}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </div>

        <div id={panelId} role="region" aria-live="polite" aria-label={`Paso ${active + 1}: ${step.layer}`} className="mt-6 grid gap-4 rounded-md border border-border bg-background p-4 sm:p-5 md:grid-cols-[1fr_16rem]">
          <div key={`${flow.id}-${step.id}`} className="pf-enter">
            <p className="eyebrow">
              Paso {active + 1} de {flow.steps.length} · {step.layer}
            </p>
            <p className="mt-2 text-lg font-semibold text-foreground">{step.title}</p>
            <p className="mt-2 leading-relaxed text-foreground">{step.responsibility}</p>
          </div>
          <dl className="grid content-start gap-3 text-sm">
            <div>
              <dt className="eyebrow">Contrato de la capa</dt>
              <dd className="mt-1 font-mono text-xs text-foreground">{step.contract}</dd>
            </div>
            <div>
              <dt className="eyebrow">Tecnologías</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {step.tech.map((t) => (
                  <span key={t} className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
                    {t}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Respaldo</dt>
              <dd className="mt-1 text-foreground">{evidenceLabels[step.evidence] ?? step.evidence}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Diagrama conceptual: encadena las capas y tecnologías descritas en el CV; no representa la topología real de ningún cliente.</p>
      </div>
    </div>
  );
}
