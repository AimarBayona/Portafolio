"use client";

import {
  FRAME_META,
  parseAddress,
  resolveAppPreferences,
  WORKSPACE_DEVICES,
  type PortfolioFrameId,
  type WorkspaceDevice,
  type WorkspaceTab,
} from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useFrameBridge } from "@/components/lab/useFrameBridge";
import { useSettings } from "@/components/settings/SettingsProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { dropReport, setReport, useExperience } from "./experience-store";

type Props = {
  tab: WorkspaceTab;
  frameUrls: Record<PortfolioFrameId, string>;
  device: WorkspaceDevice;
  zoom: number;
  /** Alto visible del viewport en px CSS. */
  viewportHeight: number;
  focused: boolean;
  compact?: boolean;
  onFocus: () => void;
  onRoute: (section: string) => void;
  onHistory: (delta: -1 | 1) => string | null;
  onOpenAddress: (app: PortfolioFrameId, section?: string) => void;
  onClose: () => void;
};

const STATUS: Record<string, { label: string; dot: string }> = {
  connecting: { label: "Conectando", dot: "animate-pulse bg-warning" },
  connected: { label: "Conectado", dot: "bg-success" },
  disconnected: { label: "Desconectado", dot: "bg-danger" },
  error: { label: "Sin conexión", dot: "bg-danger" },
};

function Icon({ d, label }: { d: string; label: string }) {
  return (
    <>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
      <span className="sr-only">{label}</span>
    </>
  );
}

const chromeBtn = "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring";

/**
 * Ventana del navegador virtual: una pestaña del Workspace con su propio puente postMessage.
 * Sólo se monta para pestañas visibles: las ocultas quedan suspendidas (sin iframe).
 */
export function BrowserWindow({ tab, frameUrls, device, zoom, viewportHeight, focused, compact, onFocus, onRoute, onHistory, onOpenAddress, onClose }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const { theme, palette, customSeed } = useTheme();
  const { appearance } = useSettings();
  const { prefs } = useExperience();
  const effective = resolveAppPreferences({ theme, palette, appearance }, prefs.apps[tab.app]);
  const src = frameUrls[tab.app];
  const meta = FRAME_META[tab.app];
  const [initialSection] = useState(() => tab.history[tab.index]);
  const [paneWidth, setPaneWidth] = useState(0);
  const [address, setAddress] = useState<string | null>(null);
  const [external, setExternal] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const bridge = useFrameBridge({
    frameId: tab.app,
    src,
    theme: effective.theme,
    palette: effective.palette,
    custom: effective.palette === "custom" ? customSeed : undefined,
    appearance: effective.appearance,
    iframeRef,
    initialSection,
    syncHash: false,
    onRoute,
  });

  // Métricas para el Architecture Inspector (store externo: no re-renderiza el Workspace).
  const overrideKey = effective.overridden.join(",");
  useEffect(() => {
    setReport({
      tabId: tab.id,
      app: tab.app,
      origin: bridge.origin,
      status: bridge.status,
      section: bridge.activeSection,
      handshakeMs: bridge.metrics.handshakeMs,
      rttMs: bridge.metrics.rttMs,
      received: bridge.metrics.received,
      sent: bridge.metrics.sent,
      rejected: bridge.metrics.rejected,
      overrides: overrideKey ? overrideKey.split(",") : [],
    });
  }, [tab.id, tab.app, bridge.origin, bridge.status, bridge.activeSection, bridge.metrics, overrideKey]);
  useEffect(() => () => dropReport(tab.id), [tab.id]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setPaneWidth(Math.floor(entry?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === windowRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const section = tab.history[tab.index] ?? bridge.activeSection;
  const shownAddress = `${src.replace(/\/$/, "")}/${section ? `#${section}` : ""}`;

  const go = useCallback(
    (delta: -1 | 1) => {
      const target = onHistory(delta);
      if (target) bridge.navigate(target);
    },
    [onHistory, bridge],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = parseAddress(address ?? shownAddress, frameUrls);
    setAddressError(null);
    setExternal(null);
    if (result.kind === "invalid") setAddressError(result.reason);
    else if (result.kind === "external") setExternal(result.url);
    else if (result.app === tab.app) {
      if (result.section) bridge.navigate(result.section);
      setAddress(null);
    } else {
      onOpenAddress(result.app, result.section);
      setAddress(null);
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void windowRef.current?.requestFullscreen?.();
  };

  // Geometría: ancho CSS del documento simulado y escala del zoom.
  const scale = zoom / 100;
  const deviceWidth = WORKSPACE_DEVICES[device].width;
  const available = Math.max(paneWidth, 280);
  const cssWidth = deviceWidth ?? Math.round(available / scale);
  const visibleHeight = fullscreen ? window.innerHeight - 96 : viewportHeight;
  const docHeight = bridge.height ?? Math.round(visibleHeight / scale);
  const status = STATUS[bridge.status] ?? STATUS.connecting!;
  const live = bridge.status === "connected" || bridge.status === "disconnected";

  return (
    <div
      ref={windowRef}
      onPointerDown={onFocus}
      onFocusCapture={onFocus}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg border bg-surface shadow-sm ${focused ? "border-border-strong ring-2 ring-ring/40" : "border-border"} ${fullscreen ? "h-screen rounded-none" : ""}`}
      style={{ borderTopColor: `var(--brand-${tab.app})`, borderTopWidth: 2 }}
    >
      <div className="flex items-center gap-1 border-b border-border bg-surface-2/60 px-2 py-1.5">
        <button type="button" className={chromeBtn} onClick={() => go(-1)} disabled={tab.index <= 0}>
          <Icon d="M10 3 5 8l5 5" label="Atrás" />
        </button>
        <button type="button" className={chromeBtn} onClick={() => go(1)} disabled={tab.index >= tab.history.length - 1}>
          <Icon d="m6 3 5 5-5 5" label="Adelante" />
        </button>
        <button type="button" className={chromeBtn} onClick={bridge.retry}>
          <Icon d="M13 8a5 5 0 1 1-1.5-3.5M13 3v2.5h-2.5" label="Recargar" />
        </button>
        <form onSubmit={submit} className="min-w-0 flex-1" role="search" aria-label={`Barra de direcciones de ${meta.label}`}>
          <label className="sr-only" htmlFor={`addr-${tab.id}`}>
            Dirección
          </label>
          <input
            id={`addr-${tab.id}`}
            value={address ?? shownAddress}
            onChange={(e) => setAddress(e.target.value)}
            onBlur={() => address === shownAddress && setAddress(null)}
            spellCheck={false}
            autoComplete="off"
            className="h-8 w-full min-w-0 rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus:border-ring"
          />
        </form>
        {!compact ? (
          <button type="button" className={chromeBtn} onClick={toggleFullscreen}>
            <Icon d={fullscreen ? "M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" : "M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"} label={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"} />
          </button>
        ) : null}
        <a href={src} target="_blank" rel="noopener noreferrer" className={chromeBtn}>
          <Icon d="M9 3h4v4M13 3 7 9M11 9v4H3V5h4" label={`Abrir ${meta.label} en una pestaña nueva`} />
        </a>
        <button type="button" className={chromeBtn} onClick={onClose}>
          <Icon d="m4 4 8 8M12 4l-8 8" label={`Cerrar ${meta.label}`} />
        </button>
      </div>

      {addressError || external ? (
        <div role="status" className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2 text-xs">
          {addressError ? <span className="text-danger">{addressError}</span> : null}
          {external ? (
            <>
              <span className="text-muted-foreground">Este sitio no autoriza ser incrustado aquí; se abre fuera del Workspace.</span>
              <a className="font-medium text-foreground underline underline-offset-2" href={external} target="_blank" rel="noopener noreferrer">
                Abrir {new URL(external).host}
              </a>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 px-3 py-1 text-[0.6875rem] text-muted-foreground">
        <span className="flex items-center gap-1.5" role="status" aria-live="polite">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${status.dot}`} />
          {meta.label} · {status.label}
        </span>
        <span className="font-mono">
          {WORKSPACE_DEVICES[device].label} · {cssWidth}px · {zoom}%{effective.overridden.length ? ` · ${effective.overridden.length} pref. propias` : ""}
        </span>
      </div>

      <div ref={viewportRef} className="relative overflow-auto bg-background" style={{ height: visibleHeight }}>
        {bridge.status !== "error" ? (
          <div className="relative mx-auto" style={{ width: cssWidth * scale, height: docHeight * scale }}>
            <iframe
              key={bridge.attempt}
              ref={iframeRef}
              src={src}
              title={`${meta.label} en el Workspace`}
              sandbox="allow-scripts allow-same-origin allow-forms"
              referrerPolicy="strict-origin-when-cross-origin"
              className={`absolute left-0 top-0 block border-0 bg-background transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`}
              style={{ width: cssWidth, height: docHeight, transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: "0 0" }}
            />
          </div>
        ) : (
          <div role="alert" className="grid h-full place-content-center gap-3 p-6 text-center text-sm">
            <p className="eyebrow">Aplicación no disponible</p>
            <p className="mx-auto max-w-sm text-muted-foreground">{bridge.lastError}</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={bridge.retry} className="min-h-10 rounded-full bg-surface-inverse px-4 text-inverse-foreground">
                Reintentar
              </button>
              <a href={src} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-border-strong px-4">
                Abrir fuera
              </a>
            </div>
          </div>
        )}
        {bridge.status === "connecting" ? (
          <div className="absolute inset-0 grid content-start gap-3 p-6" aria-hidden="true">
            <div className="skeleton h-4 w-24 rounded-sm" />
            <div className="skeleton h-8 w-3/4 rounded-md" />
            <div className="skeleton h-32 rounded-lg" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
