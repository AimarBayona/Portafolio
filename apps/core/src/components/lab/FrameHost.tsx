"use client";

import { FRAME_META, type PortfolioFrameId } from "@portfolio/contracts";
import { useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/button";
import { useFrameBridge, type FrameStatus } from "./useFrameBridge";

type Props = { frameId: PortfolioFrameId; src: string };

const STATUS_LABEL: Record<FrameStatus, string> = {
  connecting: "Conectando…",
  connected: "Conectado",
  disconnected: "Desconectado",
  error: "Sin conexión",
};

function readHash() {
  if (typeof window === "undefined") return undefined;
  const h = window.location.hash.slice(1);
  return /^[a-z0-9-]{1,40}$/.test(h) ? h : undefined;
}

export function FrameHost({ frameId, src }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { theme, palette, customSeed } = useTheme();
  const [initialSection] = useState(readHash);
  const bridge = useFrameBridge({ frameId, src, theme, palette, custom: customSeed, iframeRef, initialSection });
  const meta = FRAME_META[frameId];

  const statusLabel = STATUS_LABEL[bridge.status];
  const live = bridge.status === "connected" || bridge.status === "disconnected";

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
      {/* Navegación de secciones declarada por el frame (FRAME_READY) */}
      <div className="lg:col-span-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-2 pl-4">
          <p className="flex items-center gap-2 text-sm" role="status" aria-live="polite">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${bridge.status === "connected" ? "bg-success" : bridge.status === "connecting" ? "animate-pulse bg-warning" : "bg-danger"}`}
            />
            <span className="font-medium text-foreground">{statusLabel}</span>
            <span className="hidden font-mono text-xs text-subtle-foreground sm:inline">{src}</span>
          </p>
          {bridge.sections.length ? (
            <nav aria-label={`Secciones de ${meta.label}`} className="-mx-1 max-w-full overflow-x-auto">
              <ul className="flex gap-1 px-1">
                {bridge.sections.map((s) => {
                  const active = bridge.activeSection === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        onClick={() => bridge.navigate(s.id)}
                        className={`min-h-10 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-150 ${
                          active ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                        }`}
                      >
                        {s.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}
        </div>
      </div>

      <div className="relative min-w-0 lg:col-span-9">
        <div
          className="relative overflow-hidden rounded-lg border border-border bg-background shadow-sm"
          style={{ borderTopColor: `var(--brand-${frameId})`, borderTopWidth: 2 }}
        >
          {bridge.status !== "error" ? (
            <iframe
              key={bridge.attempt}
              ref={iframeRef}
              src={src}
              title={`Laboratorio ${meta.label}: ${meta.tagline}`}
              sandbox="allow-scripts allow-same-origin allow-forms"
              referrerPolicy="strict-origin-when-cross-origin"
              className={`block w-full border-0 transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`}
              style={{ height: bridge.height ? `${bridge.height}px` : "70vh", minHeight: 480 }}
            />
          ) : null}

          {bridge.status === "disconnected" ? (
            <div role="alert" className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-3 text-sm backdrop-blur">
              <span className="text-foreground">
                Conexión perdida con {meta.label}.{bridge.lastError ? <span className="text-muted-foreground"> {bridge.lastError}</span> : null}
              </span>
              <Button onClick={bridge.retry}>Reconectar</Button>
            </div>
          ) : null}

          {bridge.status === "connecting" ? (
            <div className="absolute inset-0 grid content-start gap-4 p-6 sm:p-10" aria-hidden="true">
              <div className="skeleton h-4 w-24 rounded-sm" />
              <div className="skeleton h-10 w-3/4 rounded-md" />
              <div className="skeleton h-4 w-2/3 rounded-sm" />
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="skeleton h-40 rounded-lg" />
                <div className="skeleton h-40 rounded-lg" />
              </div>
            </div>
          ) : null}

          {bridge.status === "error" ? (
            <div role="alert" className="grid min-h-[480px] place-content-center gap-4 p-8 text-center">
              <p className="eyebrow">Microfrontend no disponible</p>
              <p className="mx-auto max-w-md text-foreground">{bridge.lastError}</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                El fallo queda aislado en este iframe: el resto del portafolio sigue operativo. En local, ejecuta <code className="font-mono">pnpm dev</code> en la raíz; en producción, revisa la consola del iframe.
              </p>
              <div>
                <Button onClick={bridge.retry}>Reintentar conexión</Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <aside className="min-w-0 lg:col-span-3" aria-labelledby="bus-title">
        <details open className="group rounded-lg border border-border bg-surface lg:sticky lg:top-20">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 border-b border-border px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span id="bus-title" className="eyebrow">Bus postMessage</span>
            <span className="font-mono text-[0.6875rem] text-subtle-foreground">{bridge.log.length} eventos</span>
          </summary>
          <ol className="max-h-[420px] overflow-y-auto p-2 font-mono text-[0.6875rem]">
            {bridge.log.length === 0 ? <li className="px-2 py-3 text-subtle-foreground">Esperando FRAME_READY…</li> : null}
            {bridge.log.map((e) => (
              <li key={e.id} className="pf-enter grid grid-cols-[auto_1fr] gap-x-2 rounded-sm px-2 py-1.5 odd:bg-surface-2/60">
                <span className={e.direction === "in" ? "text-ev-professional" : "text-primary-ink"} aria-label={e.direction === "in" ? "entrante" : "saliente"}>
                  {e.direction === "in" ? "←" : "→"}
                </span>
                <span className="min-w-0">
                  <span className="text-foreground">{e.type}</span>
                  {e.detail ? <span className="block truncate text-muted-foreground" title={e.detail}>{e.detail}</span> : null}
                  <span className="block text-subtle-foreground">{e.at}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Mensajes reales entre este host y el iframe, validados por origin, source y esquema.
          </p>
        </details>
      </aside>
    </div>
  );
}
