"use client";

import { useRef, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { SdkForm, type SdkEvent, type SdkField, type SdkFormProps } from "./sdk-form";

/** Campos ficticios y neutros: ningún dato ni flujo de un cliente real. */
const FIELDS: readonly SdkField[] = [
  { name: "nombre", label: "Nombre completo", kind: "text", required: true, minLength: 3 },
  { name: "correo", label: "Correo", kind: "email", required: true, hint: "Sólo para la demostración; no se envía a ningún sitio." },
  { name: "tipo", label: "Tipo de solicitud", kind: "select", required: true, options: ["Consulta", "Actualización de datos", "Incidencia"] },
  { name: "detalle", label: "Detalle", kind: "textarea", maxLength: 200 },
];

type Scenario = "success" | "server" | "timeout";
const SCENARIOS: Record<Scenario, string> = { success: "Éxito", server: "Error del servicio", timeout: "Sin respuesta" };
const TIMEOUT_MS = 2500;

type LogEntry = { id: number; at: number; event: SdkEvent };

/** Servicio simulado con tiempo de espera: el SDK sólo ve una promesa que se cumple o se rechaza. */
function fakeService(scenario: Scenario, latency: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error(`El servicio no respondió en ${TIMEOUT_MS / 1000} s. Puedes reintentar.`)), TIMEOUT_MS);
    if (scenario === "timeout") return;
    window.setTimeout(
      () => {
        window.clearTimeout(timeout);
        if (scenario === "server") reject(new Error("El servicio respondió con un error (503). Puedes reintentar."));
        else resolve();
      },
      Math.min(latency, TIMEOUT_MS - 100),
    );
  });
}

function describe(e: SdkEvent): string {
  switch (e.type) {
    case "change":
    case "blur":
      return `${e.type} · ${e.field}`;
    case "validate":
      return `validate · ${e.valid ? "válido" : `${e.errors} error(es)`}`;
    case "error":
      return `error · ${e.message}`;
    default:
      return e.type;
  }
}

const seg = (on: boolean) =>
  `inline-flex min-h-9 flex-1 items-center justify-center rounded-full px-3 text-sm transition-colors ${on ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:text-foreground"}`;

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <p className="eyebrow">{label}</p>
      <div role="group" aria-label={label} className="flex gap-1 rounded-full border border-border p-1">
        {(Object.keys(options) as T[]).map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={seg(value === k)}>
            {options[k]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SdkPlayground() {
  const [validateOn, setValidateOn] = useState<NonNullable<SdkFormProps["validateOn"]>>("blur");
  const [size, setSize] = useState<NonNullable<SdkFormProps["size"]>>("md");
  const [disabled, setDisabled] = useState(false);
  const [scenario, setScenario] = useState<Scenario>("success");
  const [latency, setLatency] = useState(900);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const seq = useRef(0);
  const t0 = useRef(0);

  const onEvent = (event: SdkEvent) => {
    if (!showTyping && event.type === "change") return;
    const now = performance.now();
    if (!t0.current) t0.current = now;
    setLog((l) => [{ id: ++seq.current, at: Math.round(now - t0.current), event }, ...l].slice(0, 14));
  };

  const usage = `<SdkForm
  fields={fields}
  validateOn="${validateOn}"
  size="${size}"${disabled ? "\n  disabled" : ""}
  onSubmit={(values) => api.send(values)}
  onEvent={(e) => telemetry.track(e)}
/>`;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <section aria-labelledby="pg-props" className="rounded-lg border border-border bg-surface p-5 lg:col-span-4">
        <h2 id="pg-props" className="text-sm font-semibold text-foreground">
          Props y escenario
        </h2>
        <div className="mt-4 grid gap-4">
          <Segmented label="validateOn" value={validateOn} options={{ change: "change", blur: "blur", submit: "submit" }} onChange={setValidateOn} />
          <Segmented label="size" value={size} options={{ sm: "sm", md: "md" }} onChange={setSize} />
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm text-foreground">
            <span className="font-mono">disabled</span>
            <input type="checkbox" checked={disabled} onChange={(e) => setDisabled(e.target.checked)} className="size-5 accent-[var(--color-primary)]" />
          </label>
          <div className="border-t border-border pt-4">
            <Segmented label="Respuesta del servicio" value={scenario} options={SCENARIOS} onChange={setScenario} />
          </div>
          <label className="grid gap-1.5 text-sm text-foreground">
            <span className="flex justify-between">
              <span className="eyebrow">Latencia</span>
              <span className="font-mono text-xs text-muted-foreground">{latency} ms</span>
            </span>
            <input
              type="range"
              min={200}
              max={2400}
              step={100}
              value={latency}
              disabled={scenario === "timeout"}
              onChange={(e) => setLatency(Number(e.target.value))}
              className="accent-[var(--color-primary)]"
            />
          </label>
          <p className="text-xs leading-relaxed text-muted-foreground">Tiempo de espera fijo en {TIMEOUT_MS / 1000} s: «Sin respuesta» lo agota y el formulario ofrece reintentar.</p>
        </div>
      </section>

      <section aria-labelledby="pg-form" className="rounded-lg border border-border bg-surface p-5 lg:col-span-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="pg-form" className="text-sm font-semibold text-foreground">
            Componente
          </h2>
          <span className="font-mono text-[0.6875rem] text-subtle-foreground">&lt;SdkForm /&gt;</span>
        </div>
        <div className="mt-4">
          <SdkForm fields={FIELDS} validateOn={validateOn} size={size} disabled={disabled} submitLabel="Enviar solicitud" onSubmit={() => fakeService(scenario, latency)} onEvent={onEvent} />
        </div>
      </section>

      <section aria-labelledby="pg-events" className="flex flex-col rounded-lg border border-border bg-surface p-5 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="pg-events" className="text-sm font-semibold text-foreground">
            Eventos (onEvent)
          </h2>
          <button type="button" onClick={() => setLog([])} className="min-h-9 px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Vaciar
          </button>
        </div>
        <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={showTyping} onChange={(e) => setShowTyping(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
          Incluir cada pulsación (change)
        </label>
        <ol tabIndex={0} className="mt-3 grid max-h-80 gap-1 overflow-auto font-mono text-[0.6875rem]" aria-label="Últimos eventos">
          {log.length ? (
            log.map((l) => (
              <li key={l.id} className="arch-flow-detail flex gap-2 rounded-sm bg-surface-2/70 px-2 py-1 text-foreground">
                <span className="shrink-0 text-subtle-foreground">+{l.at}ms</span>
                <span className="min-w-0 break-words">{describe(l.event)}</span>
              </li>
            ))
          ) : (
            <li className="text-muted-foreground">Interactúa con el formulario.</li>
          )}
        </ol>
      </section>

      <section aria-labelledby="pg-contract" className="min-w-0 rounded-lg border border-border bg-surface lg:col-span-12">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <h2 id="pg-contract" className="text-sm font-semibold text-foreground">
            Uso con las props actuales
          </h2>
          <CopyButton text={usage} />
        </div>
        <pre className="overflow-x-auto px-5 py-4 font-mono text-[0.8125rem] leading-relaxed text-foreground">
          <code>{usage}</code>
        </pre>
      </section>
    </div>
  );
}
