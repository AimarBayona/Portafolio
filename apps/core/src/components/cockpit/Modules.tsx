"use client";

import {
  createMessage,
  explainHostToFrameRejection,
  FRAME_IDS,
  FRAME_META,
  isFrameToHostMessage,
  isHostToFrameMessage,
  PORTFOLIO_CHANNEL,
  PORTFOLIO_MESSAGE_VERSION,
} from "@portfolio/contracts";
import Link from "next/link";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSettings } from "@/components/settings/SettingsProvider";
import { useEcosystem } from "./ecosystem";

/* ------------------------------------------------------------------ */
/* Theme Synchronization                                                */
/* ------------------------------------------------------------------ */

const SYNC_KEYS = ["theme", "palette", "density", "radius", "shadow", "motion", "contrast", "textScale", "font"] as const;

function parseState(detail: string): Record<string, string> {
  return Object.fromEntries(detail.split(" ").map((p) => p.split("=") as [string, string]).filter((p) => p.length === 2));
}

function useHostDataset() {
  const [ds, setDs] = useState<Record<string, string>>({});
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDs({ ...root.dataset } as Record<string, string>);
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true });
    return () => mo.disconnect();
  }, []);
  return ds;
}

/**
 * Compara lo que el host tiene aplicado con lo que cada frame declara tener aplicado
 * (respuesta real a PROBE `state`). Un desajuste indica un THEME perdido o no aplicado.
 */
export function ThemeSync() {
  const { snapshots, api } = useEcosystem();
  const host = useHostDataset();
  const live = FRAME_IDS.filter((id) => snapshots[id]?.status === "connected");
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!live.length} onClick={() => live.forEach((id) => api(id)?.probe("state"))} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
          Verificar en los frames conectados
        </button>
        <span className="text-sm text-muted-foreground">
          {live.length ? `${live.length} conectados.` : "Monta al menos un microfrontend en la vista general."} Cambia tema, paleta o densidad y vuelve a verificar.
        </span>
      </div>
      <div tabIndex={0} className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[40rem] text-left font-mono text-xs">
          <caption className="sr-only">Valores aplicados en el host y en cada microfrontend</caption>
          <thead className="bg-surface-2 text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Token</th>
              <th scope="col" className="px-3 py-2 font-medium">Host</th>
              {FRAME_IDS.map((id) => <th key={id} scope="col" className="px-3 py-2 font-medium">{FRAME_META[id].label}</th>)}
            </tr>
          </thead>
          <tbody>
            {SYNC_KEYS.map((k) => (
              <tr key={k} className="border-t border-border">
                <th scope="row" className="px-3 py-2 font-normal text-muted-foreground">{k}</th>
                <td className="px-3 py-2 text-foreground">{host[k] ?? "—"}</td>
                {FRAME_IDS.map((id) => {
                  const last = snapshots[id]?.log.find((e) => e.type === "PROBE_RESULT · state");
                  const v = last?.detail ? parseState(last.detail)[k] : undefined;
                  const ok = v !== undefined && v === (host[k] ?? "—");
                  return (
                    <td key={id} className={`px-3 py-2 ${v === undefined ? "text-subtle-foreground" : ok ? "text-success" : "text-danger"}`}>
                      {v === undefined ? "sin verificar" : `${v} ${ok ? "✓" : "✕"}`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">La columna de cada frame es la última respuesta PROBE_RESULT · state recibida; no se infiere nada.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Contract Inspector                                                   */
/* ------------------------------------------------------------------ */

const SAMPLES: { label: string; value: unknown }[] = [
  { label: "HOST_READY válido", value: createMessage({ type: "HOST_READY", frameId: "react", theme: "dark", palette: "ivory" }) },
  { label: "FRAME_READY válido", value: createMessage({ type: "FRAME_READY", frameId: "angular", sections: [{ id: "overview", label: "Visión general" }] }) },
  { label: "RESIZE fuera de rango", value: { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, type: "RESIZE", frameId: "vue", height: 1e9 } },
  { label: "Frame desconocido", value: { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, type: "ROUTE", frameId: "nextjs", section: "x" } },
  { label: "Canal ajeno", value: { source: "react-devtools", payload: {} } },
];

/** Valida JSON arbitrario con las mismas funciones que usan host y frames en producción. */
export function ContractInspector() {
  const [text, setText] = useState(() => JSON.stringify(SAMPLES[0]!.value, null, 2));
  let parsed: unknown = undefined;
  let parseError: string | null = null;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    parseError = e instanceof Error ? e.message : "JSON inválido";
  }
  const h2f = parseError ? null : isHostToFrameMessage(parsed);
  const f2h = parseError ? null : isFrameToHostMessage(parsed);
  const reason = parseError ? null : explainHostToFrameRejection(parsed);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="grid content-start gap-2">
        <div className="flex flex-wrap gap-1.5">
          {SAMPLES.map((s) => (
            <button key={s.label} type="button" onClick={() => setText(JSON.stringify(s.value, null, 2))} className="min-h-9 rounded-full border border-border px-3 text-xs hover:bg-surface-2">
              {s.label}
            </button>
          ))}
        </div>
        <label htmlFor="ci-json" className="sr-only">Mensaje a validar</label>
        <textarea id="ci-json" value={text} onChange={(e) => setText(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-md border border-border-strong bg-background p-3 font-mono text-xs text-foreground" />
      </div>
      <div className="grid content-start gap-3">
      <dl className="grid content-start gap-3 text-sm" aria-live="polite">
        {parseError ? (
          <div className="rounded-md border border-danger/40 bg-danger-surface p-3">
            <dt className="font-medium text-foreground">JSON</dt>
            <dd className="mt-1 font-mono text-xs text-foreground">{parseError}</dd>
          </div>
        ) : (
          <>
            {[
              ["isHostToFrameMessage", h2f],
              ["isFrameToHostMessage", f2h],
            ].map(([k, v]) => (
              <div key={String(k)} className={`rounded-md border p-3 ${v ? "border-success/40 bg-success-surface" : "border-border bg-surface"}`}>
                <dt className="font-mono text-xs text-muted-foreground">{k}(data)</dt>
                <dd className="mt-1 font-medium text-foreground">{v ? "válido" : "no válido en esta dirección"}</dd>
              </div>
            ))}
            <div className="rounded-md border border-border bg-surface p-3">
              <dt className="font-mono text-xs text-muted-foreground">explainHostToFrameRejection(data)</dt>
              <dd className="mt-1 text-foreground">{reason ?? (h2f ? "— (mensaje válido)" : "— (no es tráfico del canal portfolio: el frame lo ignora sin responder)")}</dd>
            </div>
          </>
        )}
      </dl>
      <p className="text-xs text-muted-foreground">Validadores importados de @portfolio/contracts: los mismos que ejecutan el host y los cuatro frames.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Performance Monitor                                                  */
/* ------------------------------------------------------------------ */

type Vitals = { ttfb: number | null; dcl: number | null; load: number | null; lcp: number | null; cls: number; inp: number | null; longTasks: number; resources: number; frameDocs: number };

function useVitals(): Vitals {
  const [v, setV] = useState<Vitals>({ ttfb: null, dcl: null, load: null, lcp: null, cls: 0, inp: null, longTasks: 0, resources: 0, frameDocs: 0 });
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const readResources = () => {
      const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      setV((p) => ({ ...p, resources: res.length, frameDocs: res.filter((r) => r.initiatorType === "iframe").length }));
    };
    const readNavigation = () => {
      if (nav) setV((p) => ({ ...p, ttfb: Math.round(nav.responseStart), dcl: Math.round(nav.domContentLoadedEventEnd), load: nav.loadEventEnd ? Math.round(nav.loadEventEnd) : null }));
      readResources();
    };
    const first = requestAnimationFrame(readNavigation);
    const observers: PerformanceObserver[] = [];
    const observe = (type: string, cb: (list: PerformanceObserverEntryList) => void, extra: Record<string, unknown> = {}) => {
      if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
      const o = new PerformanceObserver(cb);
      o.observe({ type, buffered: true, ...extra } as PerformanceObserverInit);
      observers.push(o);
    };
    observe("largest-contentful-paint", (l) => {
      const last = l.getEntries().at(-1);
      if (last) setV((p) => ({ ...p, lcp: Math.round(last.startTime) }));
    });
    observe("layout-shift", (l) => {
      const add = (l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]).filter((e) => !e.hadRecentInput).reduce((s, e) => s + e.value, 0);
      setV((p) => ({ ...p, cls: Math.round((p.cls + add) * 1000) / 1000 }));
    });
    observe(
      "event",
      (l) => {
        const max = Math.max(0, ...(l.getEntries() as (PerformanceEntry & { interactionId?: number })[]).filter((e) => e.interactionId).map((e) => e.duration));
        if (max) setV((p) => ({ ...p, inp: Math.max(p.inp ?? 0, Math.round(max)) }));
      },
      { durationThreshold: 16 },
    );
    observe("longtask", (l) => setV((p) => ({ ...p, longTasks: p.longTasks + l.getEntries().length })));
    const t = window.setInterval(readResources, 3000);
    return () => {
      observers.forEach((o) => o.disconnect());
      window.clearInterval(t);
      cancelAnimationFrame(first);
    };
  }, []);
  return v;
}

export function PerformanceMonitor() {
  const v = useVitals();
  const rows: [string, string, string][] = [
    ["TTFB", v.ttfb === null ? "—" : `${v.ttfb} ms`, "responseStart de la navegación"],
    ["DOMContentLoaded", v.dcl === null ? "—" : `${v.dcl} ms`, "desde el inicio de la navegación"],
    ["load", v.load === null ? "—" : `${v.load} ms`, "evento load"],
    ["LCP", v.lcp === null ? "—" : `${v.lcp} ms`, "último candidato observado"],
    ["CLS", String(v.cls), "suma de desplazamientos sin interacción previa"],
    ["Interacción más lenta", v.inp === null ? "interactúa con la página" : `${v.inp} ms`, "aprox. de INP: máxima duración de evento con interactionId"],
    ["Tareas largas", String(v.longTasks), "> 50 ms en el hilo principal (Chromium)"],
    ["Recursos cargados", `${v.resources} (${v.frameDocs} documentos de iframe)`, "Resource Timing"],
  ];
  return (
    <div className="grid gap-3">
      <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {rows.map(([k, val, note]) => (
          <div key={k} className="bg-surface p-4">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-1 font-mono text-lg text-foreground">{val}</dd>
            <dd className="mt-1 text-[0.6875rem] leading-snug text-subtle-foreground">{note}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Medido en esta pestaña con PerformanceObserver (las métricas no soportadas por el navegador quedan en «—»). Los presupuestos y las mediciones de laboratorio
        con CPU 4× están en docs/TESTING.md y se obtienen con <code className="font-mono">pnpm e2e:vitals</code>.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Error Simulator (host)                                               */
/* ------------------------------------------------------------------ */

class Boundary extends Component<{ children: ReactNode; onReset: () => void }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div role="alert" className="grid gap-2 rounded-md border border-danger/40 bg-danger-surface p-4 text-sm">
          <p className="font-medium text-foreground">El widget falló y quedó aislado por un Error Boundary.</p>
          <p className="font-mono text-xs text-muted-foreground">{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              this.props.onReset();
            }}
            className="min-h-9 justify-self-start rounded-full border border-border-strong px-3 text-xs hover:bg-surface"
          >
            Recuperar
          </button>
        </div>
      );
    return this.props.children;
  }
}

function Fragile({ crash, count }: { crash: boolean; count: number }) {
  if (crash) throw new Error(`Fallo controlado en <Fragile> tras ${count} clics`);
  return <p className="text-sm text-foreground">Widget operativo · {count} clics</p>;
}

export function ErrorSimulator() {
  const [crash, setCrash] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="grid gap-3 rounded-lg border border-border bg-surface p-4">
        <p className="eyebrow">En el host (React)</p>
        <Boundary onReset={() => setCrash(false)}>
          <Fragile crash={crash} count={count} />
        </Boundary>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCount((c) => c + 1)} className="min-h-9 rounded-full border border-border-strong px-3 text-xs hover:bg-surface-2">Sumar clic</button>
          <button type="button" onClick={() => setCrash(true)} className="min-h-9 rounded-full border border-danger/50 px-3 text-xs text-danger hover:bg-danger-surface">Provocar error de render</button>
        </div>
        <p className="text-xs text-muted-foreground">El resto del Cockpit sigue respondiendo: el fallo no sale del boundary.</p>
      </div>
      <div className="grid content-start gap-2 rounded-lg border border-border bg-surface p-4 text-sm">
        <p className="eyebrow">En un microfrontend</p>
        <p className="text-foreground">
          En el Control Center, «Provocar un error no capturado en el frame» lanza un error real dentro del iframe; su listener global lo envía como FRAME_ERROR y
          aparece en el flujo de eventos. El host y los demás frames no se ven afectados (aislamiento por iframe).
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Component & Responsive Inspector                                     */
/* ------------------------------------------------------------------ */

export function ComponentInspector() {
  const { settings, set } = useSettings();
  const [found, setFound] = useState<[string, number][]>([]);
  useEffect(() => {
    const scan = () => {
      const counts = new Map<string, number>();
      document.querySelectorAll<HTMLElement>("[data-component]").forEach((el) => counts.set(el.dataset["component"]!, (counts.get(el.dataset["component"]!) ?? 0) + 1));
      setFound([...counts.entries()].sort());
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { subtree: true, childList: true });
    return () => mo.disconnect();
  }, []);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-pressed={settings.inspect === "on"} onClick={() => set("inspect", settings.inspect === "on" ? "off" : "on")} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
          {settings.inspect === "on" ? "Desactivar" : "Activar"} modo de inspección
        </button>
        <span className="text-sm text-muted-foreground">Contornea cada pieza marcada y muestra su componente y archivo, en cualquier página.</span>
      </div>
      <ul className="grid gap-1 font-mono text-xs sm:grid-cols-2">
        {found.map(([name, n]) => (
          <li key={name} className="flex justify-between gap-3 rounded-sm bg-surface-2/60 px-2 py-1.5">
            <span className="truncate text-foreground">{name}</span>
            <span className="text-muted-foreground">×{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const BREAKPOINTS = [
  ["sm", 640],
  ["md", 768],
  ["lg", 1024],
  ["xl", 1280],
] as const;

function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

export function ResponsiveInspector() {
  const size = useSyncExternalStore(
    subscribeResize,
    () => `${window.innerWidth}×${window.innerHeight}·${window.devicePixelRatio}·${window.matchMedia("(pointer: coarse)").matches ? "táctil" : "fino"}`,
    () => "—",
  );
  const [dims, dpr, pointer] = size.split("·");
  const width = Number(dims?.split("×")[0]) || 0;
  const bp = BREAKPOINTS.filter(([, w]) => width >= w).at(-1)?.[0] ?? "base (< 640)";
  return (
    <div className="grid gap-3">
      <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
        {[
          ["Viewport", dims ?? "—"],
          ["Breakpoint activo", bp],
          ["Densidad de píxeles", dpr ?? "—"],
          ["Puntero", pointer ?? "—"],
        ].map(([k, val]) => (
          <div key={k} className="bg-surface p-4">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-1 font-mono text-foreground">{val}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        Para ver cualquier página a 320, 375, 390, 430, 768, 1024, 1280, 1440 o 1920 px con iframes reales, usa el{" "}
        <Link href="/responsive" className="text-foreground underline decoration-border-strong underline-offset-4">Responsive Lab</Link>.
      </p>
    </div>
  );
}
