"use client";

import type { Adr } from "@portfolio/content";
import { useEffect, useId, useState } from "react";

type View = "record" | "compare";

const slug = (id: string) => id.toLowerCase();

/**
 * ADRs explorables: índice a la izquierda y, a la derecha, el registro completo o la
 * comparación entre la opción elegida y las alternativas descartadas. El ancla
 * `#adr-00x` abre directamente su decisión (enlaces desde las fichas de proyecto).
 */
export function AdrExplorer({ adrs }: { adrs: Adr[] }) {
  const [current, setCurrent] = useState(adrs[0]?.id ?? "");
  const [view, setView] = useState<View>("record");
  const panelId = useId();

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      const hit = adrs.find((a) => slug(a.id) === h);
      if (hit) {
        setCurrent(hit.id);
        document.getElementById("adr-title")?.scrollIntoView({ block: "start" });
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [adrs]);

  const select = (id: string) => {
    setCurrent(id);
    history.replaceState(null, "", `#${slug(id)}`);
  };

  const adr = adrs.find((a) => a.id === current) ?? adrs[0];
  if (!adr) return null;

  const seg = (on: boolean) =>
    `inline-flex min-h-9 items-center rounded-full px-3.5 text-sm transition-colors ${on ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[18rem_1fr]">
      <nav aria-label="Índice de decisiones">
        <ol className="grid gap-1 lg:sticky lg:top-24">
          {adrs.map((a) => {
            const on = a.id === adr.id;
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => select(a.id)}
                  aria-current={on ? "true" : undefined}
                  aria-controls={panelId}
                  className={`flex min-h-11 w-full items-start gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                    on ? "border-primary/40 bg-primary-soft text-foreground" : "border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  }`}
                >
                  <span className="mt-0.5 font-mono text-[0.6875rem] text-subtle-foreground">{a.id.replace("ADR-", "")}</span>
                  <span className="leading-snug">{a.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <article id={panelId} aria-labelledby={`${adr.id}-t`} className="min-w-0 rounded-lg border border-border bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground">{adr.id}</span>
            <span className="rounded-full border border-success/40 px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">{adr.status}</span>
          </div>
          <div role="group" aria-label="Vista" className="flex gap-1 rounded-full border border-border p-1">
            <button type="button" aria-pressed={view === "record"} onClick={() => setView("record")} className={seg(view === "record")}>
              Registro
            </button>
            <button type="button" aria-pressed={view === "compare"} onClick={() => setView("compare")} className={seg(view === "compare")}>
              Comparar alternativas
            </button>
          </div>
        </div>
        <h3 id={`${adr.id}-t`} className="mt-3 text-xl font-semibold text-foreground">
          {adr.title}
        </h3>

        <div key={`${adr.id}-${view}`} className="arch-flow-detail">
          {view === "record" ? (
            <dl className="mt-5 grid gap-5 text-[0.9375rem] leading-relaxed md:grid-cols-2">
              <div>
                <dt className="eyebrow">Contexto</dt>
                <dd className="mt-1 text-foreground">{adr.context}</dd>
              </div>
              <div>
                <dt className="eyebrow">Restricciones</dt>
                <dd className="mt-1 text-foreground">
                  <ul className="grid gap-1">
                    {adr.constraints.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Decisión</dt>
                <dd className="mt-1 text-foreground">{adr.decision}</dd>
              </div>
              <div>
                <dt className="eyebrow">Implementación</dt>
                <dd className="mt-1 text-foreground">{adr.implementation}</dd>
              </div>
            </dl>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <section aria-label="Opción elegida" className="rounded-md border border-primary/40 bg-primary-soft p-4 md:row-span-2">
                <p className="eyebrow text-foreground">Elegida</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground">{adr.decision}</p>
                <p className="eyebrow mt-4">Ventajas</p>
                <ul className="mt-1 grid gap-1 text-sm text-foreground">
                  {adr.advantages.map((c) => (
                    <li key={c}>+ {c}</li>
                  ))}
                </ul>
                <p className="eyebrow mt-4">Limitaciones aceptadas</p>
                <ul className="mt-1 grid gap-1 text-sm text-muted-foreground">
                  {adr.limitations.map((c) => (
                    <li key={c}>− {c}</li>
                  ))}
                </ul>
              </section>
              {adr.alternatives.map((a) => (
                <section key={a.option} aria-label={`Alternativa: ${a.option}`} className="rounded-md border border-border bg-surface-2/60 p-4">
                  <p className="eyebrow">Descartada</p>
                  <p className="mt-2 font-semibold text-foreground">{a.option}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{a.reason}</p>
                </section>
              ))}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
