"use client";

import { labEntries } from "@portfolio/content";
import {
  closeTab,
  decodeExperience,
  EXPERIENCE_URL_PARAM,
  FRAME_IDS,
  FRAME_META,
  isFramePath,
  isPortfolioFrameId,
  LAYOUT_SLOTS,
  openApp,
  pushSection,
  setLayout,
  showTab,
  stepHistory,
  WORKSPACE_DEVICES,
  WORKSPACE_LAYOUTS,
  ZOOM_LEVELS,
  type PortfolioFrameId,
  type WorkspaceDevice,
  type WorkspaceLayout,
  type ZoomLevel,
} from "@portfolio/contracts";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppPreferences } from "./AppPreferences";
import { BrowserWindow } from "./BrowserWindow";
import { useExperience, useHydrated, useReports, writeExperience } from "./experience-store";

const LAYOUT_LABEL: Record<WorkspaceLayout, string> = { single: "Una", split: "Dividida", grid: "Cuadrícula", pip: "Flotante" };
const VIEWPORT_HEIGHT: Record<WorkspaceLayout, number> = { single: 640, split: 600, grid: 420, pip: 640 };

const seg = (on: boolean) =>
  `inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${on ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"}`;

/** Interpreta `?xp=` y `?open=` (se leen una vez al montar). */
function readParams(q: URLSearchParams) {
  const xp = q.get(EXPERIENCE_URL_PARAM);
  const open = q.get("open");
  const at = q.get("at");
  const shared = xp ? decodeExperience(xp) : null;
  return { shared, invalidShared: Boolean(xp) && !shared, open: isPortfolioFrameId(open) ? open : null, at: isFramePath(at) ? at : null };
}

function stripParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete(EXPERIENCE_URL_PARAM);
  url.searchParams.delete("open");
  url.searchParams.delete("at");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

/** Debe ir dentro de <Suspense>: lee los parámetros de la URL con useSearchParams. */
export function Workspace({ frameUrls }: { frameUrls: Record<PortfolioFrameId, string> }) {
  const hydrated = useHydrated();
  const search = useSearchParams();
  return hydrated ? <WorkspaceClient frameUrls={frameUrls} search={search.toString()} /> : <WorkspaceSkeleton />;
}

export function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4">
      <div className="skeleton h-12 rounded-lg" />
      <div className="skeleton h-[640px] rounded-xl" />
    </div>
  );
}

function WorkspaceClient({ frameUrls, search }: { frameUrls: Record<PortfolioFrameId, string>; search: string }) {
  const { prefs, update } = useExperience();
  const ws = prefs.workspace;
  // El enlace compartido se evalúa al montar (llega desde fuera, con carga completa).
  const [params] = useState(() => readParams(new URLSearchParams(search)));
  const [shared, setShared] = useState(params.shared);
  const [panel, setPanel] = useState<"prefs" | "inspector" | null>(null);
  const handled = useRef<string | null>(null);
  const { open, at } = readParams(new URLSearchParams(search));

  // `?open=react[&at=area/demo]` (desde la página de cada laboratorio): abre la app en esa
  // ubicación y limpia la URL. Se reutiliza una pestaña sólo si ya está en el mismo sitio.
  useEffect(() => {
    if (handled.current === search) return;
    handled.current = search;
    if (open) {
      update((p) => {
        const existing = p.workspace.tabs.find((t) => t.app === open && (!at || t.history[t.index] === at));
        return { ...p, workspace: existing ? showTab(p.workspace, existing.id, p.workspace.focus) : openApp(p.workspace, open, at ?? undefined) };
      });
    }
    if (open || params.invalidShared) stripParams();
  }, [search, open, at, params.invalidShared, update]);

  const setWs = (fn: (w: typeof ws) => typeof ws) => update((p) => ({ ...p, workspace: fn(p.workspace) }));
  const visibleApps = [...new Set(ws.panes.map((id) => ws.tabs.find((t) => t.id === id)?.app).filter((a): a is PortfolioFrameId => Boolean(a)))];
  const height = VIEWPORT_HEIGHT[ws.layout];
  const focusedTab = ws.tabs.find((t) => t.id === ws.panes[ws.focus]);

  const paneClass = useMemo(() => {
    if (ws.layout === "split") return "grid gap-3 lg:grid-cols-2";
    if (ws.layout === "grid") return "grid gap-3 md:grid-cols-2";
    return "grid gap-3";
  }, [ws.layout]);

  return (
    <div className="grid gap-4">
      {shared ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-strong bg-surface p-3 text-sm">
          <span>Has abierto un enlace con una configuración de exploración ({Object.keys(shared.apps).length} app(s) con preferencias, distribución «{LAYOUT_LABEL[shared.workspace.layout]}»).</span>
          <span className="flex gap-2">
            <button
              type="button"
              className={seg(true)}
              onClick={() => {
                update((p) => ({ ...p, apps: shared.apps, workspace: shared.workspace }));
                setShared(null);
                stripParams();
              }}
            >
              Aplicar
            </button>
            <button
              type="button"
              className={seg(false)}
              onClick={() => {
                setShared(null);
                stripParams();
              }}
            >
              Descartar
            </button>
          </span>
        </div>
      ) : params.invalidShared ? (
        <p role="alert" className="rounded-lg border border-border bg-surface p-3 text-sm text-danger">
          El enlace compartido no contiene una configuración válida y se ha ignorado.
        </p>
      ) : null}

      <div id="workspace-dock" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Abrir aplicación en el panel activo">
          <span className="px-2 text-xs text-subtle-foreground">Abrir</span>
          {FRAME_IDS.map((app) => (
            <button key={app} type="button" className={seg(false)} onClick={() => setWs((w) => openApp(w, app))}>
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${app})` }} />
              {FRAME_META[app].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Distribución">
          {WORKSPACE_LAYOUTS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={ws.layout === l} className={seg(ws.layout === l)} onClick={() => setWs((w) => setLayout(w, l))}>
              {LAYOUT_LABEL[l]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-1">
            Dispositivo
            <select className="h-9 rounded-md border border-border bg-background px-2 text-foreground" value={ws.device} onChange={(e) => setWs((w) => ({ ...w, device: e.target.value as WorkspaceDevice }))}>
              {(Object.keys(WORKSPACE_DEVICES) as WorkspaceDevice[]).map((d) => (
                <option key={d} value={d}>
                  {WORKSPACE_DEVICES[d].label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1">
            Zoom
            <select className="h-9 rounded-md border border-border bg-background px-2 text-foreground" value={ws.zoom} onChange={(e) => setWs((w) => ({ ...w, zoom: Number(e.target.value) as ZoomLevel }))}>
              {ZOOM_LEVELS.map((z) => (
                <option key={z} value={z}>
                  {z}%
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="ml-auto flex gap-1">
          <button type="button" aria-expanded={panel === "prefs"} className={seg(panel === "prefs")} onClick={() => setPanel((p) => (p === "prefs" ? null : "prefs"))}>
            Preferencias
          </button>
          <button type="button" aria-expanded={panel === "inspector"} className={seg(panel === "inspector")} onClick={() => setPanel((p) => (p === "inspector" ? null : "inspector"))}>
            Inspector
          </button>
        </div>
      </div>

      {ws.tabs.length ? (
        <nav aria-label="Pestañas abiertas" className="-mx-1 overflow-x-auto">
          <ul className="flex min-w-max gap-1 px-1">
            {ws.tabs.map((t) => {
              const pane = ws.panes.indexOf(t.id);
              const section = t.history[t.index];
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-current={pane === ws.focus ? "true" : undefined}
                    onClick={() => setWs((w) => showTab(w, t.id, w.focus))}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs ${pane === ws.focus ? "border-border-strong bg-surface text-foreground" : "border-transparent text-muted-foreground hover:bg-surface-2"}`}
                    title={pane === -1 ? "Suspendida: se carga al mostrarla" : `Visible en el panel ${pane + 1}`}
                  >
                    <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: `var(--brand-${t.app})`, opacity: pane === -1 ? 0.4 : 1 }} />
                    {FRAME_META[t.app].label}
                    {section ? <span className="font-mono text-subtle-foreground">#{section}</span> : null}
                    {pane === -1 ? <span className="text-subtle-foreground">(suspendida)</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      <div className={`grid gap-4 ${panel ? "xl:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}>
        <div className="min-w-0 rounded-xl border border-border-strong bg-surface-2/40 p-2 shadow-sm sm:p-3" aria-label="Escritorio virtual" role="region">
          <div className={`relative ${ws.layout === "pip" ? "grid gap-3" : paneClass}`}>
            {ws.panes.map((tabId, pane) => {
              const tab = ws.tabs.find((t) => t.id === tabId);
              const floating = ws.layout === "pip" && pane === 1;
              const wrapper = floating ? "md:absolute md:bottom-4 md:right-4 md:z-10 md:w-[min(26rem,45%)] md:shadow-xl" : "min-w-0";
              if (!tab)
                return (
                  <div key={`empty-${pane}`} className={wrapper}>
                    <EmptyPane focused={ws.focus === pane} height={floating ? 260 : height} onFocus={() => setWs((w) => ({ ...w, focus: pane }))} onOpen={(app) => setWs((w) => openApp(w, app, undefined, pane))} />
                  </div>
                );
              return (
                <div key={tab.id} className={wrapper}>
                  <BrowserWindow
                    tab={tab}
                    frameUrls={frameUrls}
                    device={ws.device}
                    zoom={ws.zoom}
                    viewportHeight={floating ? 300 : height}
                    compact={floating}
                    focused={ws.focus === pane && ws.panes.length > 1}
                    onFocus={() => ws.focus !== pane && setWs((w) => ({ ...w, focus: pane }))}
                    onRoute={(section) => setWs((w) => pushSection(w, tab.id, section))}
                    onHistory={(delta) => {
                      const { section } = stepHistory(ws, tab.id, delta);
                      setWs((w) => stepHistory(w, tab.id, delta).ws);
                      return section;
                    }}
                    onOpenAddress={(app, section) => setWs((w) => openApp(w, app, section, pane))}
                    onClose={() => setWs((w) => closeTab(w, tab.id))}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {panel === "prefs" ? <AppPreferences initialApp={focusedTab?.app ?? "react"} /> : null}
        {panel === "inspector" ? <Inspector /> : null}
      </div>

      {visibleApps.length >= 2 ? <Comparison apps={visibleApps} /> : null}

      <p className="text-xs text-muted-foreground">
        Hasta {LAYOUT_SLOTS.grid} aplicaciones visibles a la vez; las pestañas ocultas quedan suspendidas (sin iframe) y se reconectan al mostrarlas. La sesión se guarda en este navegador.{" "}
        <button type="button" className="underline underline-offset-2" onClick={() => writeExperience({ ...prefs, workspace: { ...ws, tabs: [], panes: ws.panes.map(() => null) } })}>
          Cerrar todas las pestañas
        </button>
      </p>
    </div>
  );
}

function EmptyPane({ focused, height, onFocus, onOpen }: { focused: boolean; height: number; onFocus: () => void; onOpen: (app: PortfolioFrameId) => void }) {
  return (
    <div onPointerDown={onFocus} className={`grid place-content-center gap-3 rounded-lg border border-dashed p-6 text-center ${focused ? "border-border-strong" : "border-border"}`} style={{ minHeight: Math.min(height, 360) }}>
      <p className="text-sm text-muted-foreground">Panel vacío. Abre una aplicación aquí:</p>
      <div className="flex flex-wrap justify-center gap-1">
        {FRAME_IDS.map((app) => (
          <button key={app} type="button" className={seg(false)} onClick={() => onOpen(app)}>
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${app})` }} />
            {FRAME_META[app].label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Architecture Inspector: estado real de cada app cargada, medido en este navegador. */
function Inspector() {
  const reports = [...useReports().values()];
  return (
    <section aria-labelledby="inspector-t" className="grid content-start gap-3 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 id="inspector-t" className="eyebrow">
          Architecture Inspector
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">Apps montadas, su origen, el estado del handshake y los mensajes postMessage medidos en este navegador.</p>
      </div>
      {reports.length === 0 ? <p className="text-sm text-muted-foreground">Ninguna aplicación cargada.</p> : null}
      {reports.map((r) => (
        <dl key={r.tabId} className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-md bg-surface-2/60 p-3 font-mono text-[0.6875rem]">
          <dt className="col-span-2 flex items-center gap-1.5 font-sans text-sm text-foreground">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${r.app})` }} />
            {FRAME_META[r.app].label} {FRAME_META[r.app].version}
          </dt>
          <dd className="col-span-2 truncate text-subtle-foreground" title={r.origin}>
            {r.origin}
          </dd>
          <dt className="text-subtle-foreground">estado</dt>
          <dd className="text-foreground">{r.status}</dd>
          <dt className="text-subtle-foreground">sección</dt>
          <dd className="text-foreground">{r.section ?? "—"}</dd>
          <dt className="text-subtle-foreground">handshake</dt>
          <dd className="text-foreground">{r.handshakeMs === null ? "—" : `${r.handshakeMs} ms`}</dd>
          <dt className="text-subtle-foreground">latido (RTT)</dt>
          <dd className="text-foreground">{r.rttMs === null ? "—" : `${r.rttMs} ms`}</dd>
          <dt className="text-subtle-foreground">recibidos / enviados</dt>
          <dd className="text-foreground">
            {r.received} / {r.sent}
          </dd>
          <dt className="text-subtle-foreground">rechazados</dt>
          <dd className={r.rejected ? "text-danger" : "text-foreground"}>{r.rejected}</dd>
          <dt className="text-subtle-foreground">pref. propias</dt>
          <dd className="text-foreground">{r.overrides.length ? r.overrides.join(", ") : "ninguna"}</dd>
        </dl>
      ))}
    </section>
  );
}

/** Comparación de las apps visibles con el contenido documentado de cada laboratorio. */
function Comparison({ apps }: { apps: PortfolioFrameId[] }) {
  return (
    <section aria-labelledby="compare-t" className="rounded-lg border border-border bg-surface p-4">
      <h2 id="compare-t" className="eyebrow">
        Comparar laboratorios visibles
      </h2>
      <div className="mt-3 grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(14rem, 1fr))` }}>
        {apps.map((app) => {
          const lab = labEntries.find((l) => l.frameId === app);
          return (
            <div key={app} className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${app})` }} />
                {FRAME_META[app].label} {FRAME_META[app].version} · {lab?.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{lab?.focus}</p>
              <ul className="mt-2 grid gap-1 text-xs text-foreground">
                {lab?.demonstrates.map((d) => (
                  <li key={d} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-subtle-foreground">
                      ·
                    </span>
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
