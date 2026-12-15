"use client";

import { AI_STATES, evaluateGate, type GateInput } from "@portfolio/content";
import { useState } from "react";

const WHO_TONE: Record<(typeof AI_STATES)[number]["who"], string> = {
  herramienta: "border-border-strong text-muted-foreground",
  IA: "border-primary-ink/50 text-foreground",
  "persona + IA": "border-primary-ink/50 text-foreground",
  persona: "border-success/50 text-foreground",
};

/** Máquina de estados del flujo con IA, recorrible paso a paso. Es ilustrativa: no ejecuta nada. */
export function AiStateMachine() {
  const [i, setI] = useState(0);
  const s = AI_STATES[i]!;
  return (
    <div className="grid gap-4">
      <ol aria-label="Estados del flujo" className="flex gap-1 overflow-x-auto pb-1">
        {AI_STATES.map((st, n) => (
          <li key={st.id} className="shrink-0">
            <button
              type="button"
              aria-current={n === i ? "step" : undefined}
              onClick={() => setI(n)}
              className={`grid min-h-12 min-w-24 content-center rounded-md border px-2.5 text-left text-xs ${
                n === i ? "border-primary-ink bg-primary-soft text-foreground" : n < i ? "border-border bg-surface-2 text-muted-foreground" : "border-border text-muted-foreground hover:bg-surface-2"
              }`}
            >
              <span className="font-mono text-[0.625rem] text-subtle-foreground">{String(n + 1).padStart(2, "0")}</span>
              {st.label}
            </button>
          </li>
        ))}
      </ol>
      <div className="grid gap-3 rounded-lg border border-border bg-surface p-5 sm:grid-cols-[1fr_auto]" aria-live="polite">
        <div className="grid gap-2">
          <p className="flex flex-wrap items-center gap-2">
            <code className="font-mono text-xs text-muted-foreground">{s.id}</code>
            <span className={`rounded-full border px-2 py-0.5 text-[0.6875rem] ${WHO_TONE[s.who]}`}>{s.who}</span>
          </p>
          <p className="text-foreground">{s.does}</p>
          {s.artifact ? (
            <p className="text-sm text-muted-foreground">
              Artefacto: <code className="font-mono text-xs text-foreground">{s.artifact}</code>
            </p>
          ) : null}
        </div>
        <div className="flex gap-2 self-end">
          <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2 disabled:opacity-40">
            Anterior
          </button>
          <button type="button" disabled={i === AI_STATES.length - 1} onClick={() => setI(i + 1)} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90 disabled:opacity-40">
            Siguiente
          </button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Estados persistidos: si el proceso se interrumpe, se reanuda desde el último completado. También existen los estados terminales COMPLETED, FAILED y
        BLOCKED.
      </p>
    </div>
  );
}

type Tri = "ok" | "fail" | "skip";
const TRI: Record<Tri, boolean | null> = { ok: true, fail: false, skip: null };

function TriChoice({ label, value, onChange, allowSkip = true }: { label: string; value: Tri; onChange: (v: Tri) => void; allowSkip?: boolean }) {
  const opts: [Tri, string][] = [["ok", "superado"], ["fail", "fallido"], ...(allowSkip ? ([["skip", "no ejecutado"]] as [Tri, string][]) : [])];
  return (
    <fieldset className="grid gap-1">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {opts.map(([v, l]) => (
          <label key={v} className={`inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3 text-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${value === v ? "border-primary-ink bg-primary-soft text-foreground" : "border-border text-muted-foreground hover:bg-surface-2"}`}>
            <input type="radio" className="sr-only" checked={value === v} onChange={() => onChange(v)} />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Evalúa en vivo las reglas del quality gate (reimplementadas en @portfolio/content, con pruebas). */
export function GateEvaluator() {
  const [build, setBuild] = useState<Tri>("ok");
  const [tests, setTests] = useState<Tri>("ok");
  const [postman, setPostman] = useState<Tri>("skip");
  const [ac, setAc] = useState<Tri>("ok");
  const [pos, setPos] = useState<Tri>("ok");
  const [neg, setNeg] = useState<Tri>("fail");
  const input: GateInput = {
    build: TRI[build],
    tests: TRI[tests],
    postmanExecuted: TRI[postman],
    acceptanceCriteria: ac === "ok",
    positiveScenarios: pos === "ok",
    negativeScenarios: neg === "ok",
  };
  const r = evaluateGate(input);
  const tone = r.passed ? "border-success/50 bg-success-surface" : r.readyForReview ? "border-warning/60 bg-warning-surface" : "border-danger/50 bg-danger-surface";
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="grid gap-4 sm:grid-cols-2">
        <TriChoice label="Build" value={build} onChange={setBuild} />
        <TriChoice label="Pruebas" value={tests} onChange={setTests} />
        <TriChoice label="Colección Postman ejecutada" value={postman} onChange={setPostman} />
        <TriChoice label="Criterios de aceptación en la tarea" value={ac} onChange={setAc} allowSkip={false} />
        <TriChoice label="Escenario positivo generado" value={pos} onChange={setPos} allowSkip={false} />
        <TriChoice label="Escenario negativo generado" value={neg} onChange={setNeg} allowSkip={false} />
      </div>
      <div className={`grid content-start gap-2 rounded-lg border p-5 ${tone}`} role="status">
        <p className="text-lg font-semibold text-foreground">{r.summary}</p>
        <dl className="grid gap-1 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">passed</dt><dd className="font-mono text-foreground">{String(r.passed)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">readyForReview</dt><dd className="font-mono text-foreground">{String(r.readyForReview)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Críticos fallidos</dt><dd className="text-right text-foreground">{r.failedCritical.join(", ") || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">No ejecutado</dt><dd className="text-right text-foreground">{r.notRun.join(", ") || "—"}</dd></div>
        </dl>
        <p className="text-xs text-muted-foreground">
          Lo no ejecutado no se cuenta como superado: se informa. Aun con todo en verde, la tarea queda «lista para revisión», no «terminada».
        </p>
      </div>
    </div>
  );
}
