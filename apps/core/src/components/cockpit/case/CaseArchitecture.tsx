"use client";

import { CASE_EDGES, CASE_LAYERS, REQUEST_TRACE, type CaseLayerId } from "@portfolio/content";
import { useState } from "react";

const BY_ID = Object.fromEntries(CASE_LAYERS.map((l) => [l.id, l])) as Record<CaseLayerId, (typeof CASE_LAYERS)[number]>;

/** Posición de cada capa en la rejilla del diagrama (fila / columna en escritorio). */
const PLACE: Record<CaseLayerId, string> = {
  console: "lg:col-start-3 lg:row-start-1",
  bff: "lg:col-start-3 lg:row-start-2",
  azure: "lg:col-start-1 lg:row-start-2",
  ai: "lg:col-start-5 lg:row-start-2",
  mongo: "lg:col-start-1 lg:row-start-3",
  ms: "lg:col-start-3 lg:row-start-3",
  git: "lg:col-start-5 lg:row-start-3",
  oracle: "lg:col-start-3 lg:row-start-4",
};

/**
 * Diagrama de capas del caso con dos modos: explorar una capa o seguir paso a paso una
 * petición de prueba desde la consola hasta Oracle. Los datos salen de @portfolio/content.
 */
export function CaseArchitecture() {
  const [selected, setSelected] = useState<CaseLayerId>("bff");
  const [step, setStep] = useState<number | null>(null);
  const active: CaseLayerId = step === null ? selected : REQUEST_TRACE[step]!.layer;
  const layer = BY_ID[active];
  const edges = CASE_EDGES.filter((e) => e.from === active || e.to === active);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {step === null ? (
            <button type="button" onClick={() => setStep(0)} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
              Seguir una petición de prueba
            </button>
          ) : (
            <>
              <button type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, (s ?? 0) - 1))} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2 disabled:opacity-40">
                Anterior
              </button>
              <button type="button" disabled={step === REQUEST_TRACE.length - 1} onClick={() => setStep((s) => Math.min(REQUEST_TRACE.length - 1, (s ?? 0) + 1))} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90 disabled:opacity-40">
                Siguiente
              </button>
              <button type="button" onClick={() => setStep(null)} className="min-h-10 rounded-full px-3 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Salir del recorrido
              </button>
              <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
                Paso {step + 1} de {REQUEST_TRACE.length}
              </span>
            </>
          )}
        </div>

        <ol aria-label="Capas del sistema" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 lg:grid-rows-4">
          {CASE_LAYERS.map((l) => {
            const on = l.id === active;
            const linked = !on && edges.some((e) => e.from === l.id || e.to === l.id);
            return (
              <li key={l.id} className={`lg:col-span-1 ${PLACE[l.id]}`}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setStep(null);
                    setSelected(l.id);
                  }}
                  className={`grid h-full min-h-20 w-full content-start gap-1 rounded-lg border p-3 text-left transition-colors ${
                    on ? "border-primary-ink bg-primary-soft" : linked ? "border-border-strong bg-surface" : "border-border bg-surface/60 hover:border-border-strong"
                  }`}
                >
                  <span className="text-sm font-semibold leading-tight text-foreground">{l.name}</span>
                  <span className="line-clamp-2 font-mono text-[0.6875rem] leading-snug text-muted-foreground">{l.tech.slice(0, 2).join(" · ")}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted-foreground">El borde reforzado marca las capas conectadas con la seleccionada.</p>
      </div>

      <div className="grid content-start gap-4 rounded-lg border border-border bg-surface p-5" aria-live="polite">
        {step !== null ? (
          <div className="rounded-md border border-primary-ink/40 bg-primary-soft p-3">
            <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Recorrido · paso {step + 1}</p>
            <p className="mt-1 text-sm text-foreground">{REQUEST_TRACE[step]!.step}</p>
          </div>
        ) : null}
        <div>
          <h3 className="text-lg font-semibold text-foreground">{layer.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{layer.role}</p>
        </div>
        <ul className="grid gap-1.5 text-sm text-foreground">
          {layer.responsibilities.map((r) => (
            <li key={r} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-md bg-surface-2 p-3 text-sm">
          <p className="eyebrow">Decisión</p>
          <p className="mt-1 text-foreground">{layer.decision}</p>
        </div>
        <div>
          <p className="eyebrow">Conexiones</p>
          <ul className="mt-1 grid gap-1 font-mono text-xs text-muted-foreground">
            {edges.map((e) => (
              <li key={`${e.from}-${e.to}`}>
                {BY_ID[e.from].name} → {BY_ID[e.to].name}: <span className="text-foreground">{e.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="flex flex-wrap gap-1.5">
          {layer.tech.map((t) => (
            <span key={t} className="rounded-full border border-border px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">{t}</span>
          ))}
        </p>
      </div>
    </div>
  );
}
