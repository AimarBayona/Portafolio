"use client";

import { FRAME_META, PORTFOLIO_MESSAGE_VERSION, isFramePath, resolveAppPreferences, type PortfolioFrameId } from "@portfolio/contracts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useExperience } from "@/components/workspace/experience-store";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useSettings } from "@/components/settings/SettingsProvider";
import { Button } from "@/components/ui/button";
import { publishLabLocation } from "./lab-location";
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
  return isFramePath(h) ? h : undefined;
}

export function FrameHost({ frameId, src }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { theme, palette, customSeed } = useTheme();
  const { appearance } = useSettings();
  const { prefs } = useExperience();
  // Nivel 2: preferencias propias de esta app (Workspace) sobre las globales.
  const effective = resolveAppPreferences({ theme, palette, appearance }, prefs.apps[frameId]);
  const [initialSection] = useState(readHash);
  const bridge = useFrameBridge({
    frameId,
    src,
    theme: effective.theme,
    palette: effective.palette,
    custom: effective.palette === "custom" ? customSeed : undefined,
    iframeRef,
    initialSection,
    appearance: effective.appearance,
  });
  const meta = FRAME_META[frameId];

  const statusLabel = STATUS_LABEL[bridge.status];
  const rejected = bridge.metrics.rejected;
  const valid = bridge.metrics.received;
  const live = bridge.status === "connected" || bridge.status === "disconnected";
  // El frame dibuja su propia navegación: el host no la duplica y le da altura de ventana
  // (el laboratorio desplaza su contenido y su barra lateral queda fija).
  const frameNav = bridge.nav === "frame";
  const { route, navigate, sections } = bridge;
  const home = sections[0]?.id ?? null;
  useEffect(() => {
    publishLabLocation(frameId, { trail: route?.trail ?? [], home, navigate });
  }, [frameId, route, home, navigate]);
  useEffect(() => () => publishLabLocation(frameId, null), [frameId]);
  const workspaceHref = `/workspace?open=${frameId}${route ? `&at=${encodeURIComponent(route.path)}` : ""}`;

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
            <Link href={workspaceHref} className="ml-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
              Abrir en Workspace{effective.overridden.length ? ` · ${effective.overridden.length} pref. propias` : ""}
            </Link>
          </p>
          {bridge.sections.length && !frameNav ? (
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
              style={frameNav ? { height: "calc(100dvh - 6rem)", minHeight: 520 } : { height: bridge.height ? `${bridge.height}px` : "70vh", minHeight: 480 }}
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

      <aside className="hidden min-w-0 md:block lg:col-span-3" aria-labelledby="bus-title">
        <details open className="group rounded-lg border border-border bg-surface lg:sticky lg:top-20">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 border-b border-border px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span id="bus-title" className="eyebrow">Inspector postMessage</span>
            <span className="font-mono text-[0.6875rem] text-subtle-foreground">{bridge.log.length} eventos</span>
          </summary>
          <dl className="grid grid-cols-3 border-b border-border text-center font-mono text-[0.6875rem]">
            <div className="px-2 py-2">
              <dt className="text-subtle-foreground">protocolo</dt>
              <dd className="text-foreground">v{PORTFOLIO_MESSAGE_VERSION}</dd>
            </div>
            <div className="border-x border-border px-2 py-2">
              <dt className="text-subtle-foreground">válidos</dt>
              <dd className="text-success">{valid}</dd>
            </div>
            <div className="px-2 py-2">
              <dt className="text-subtle-foreground">rechazados</dt>
              <dd className={rejected ? "text-danger" : "text-foreground"}>{rejected}</dd>
            </div>
          </dl>
          <ol className="max-h-[460px] overflow-y-auto p-2 font-mono text-[0.6875rem]" aria-label="Eventos del bus, del más reciente al más antiguo">
            {bridge.log.length === 0 ? <li className="px-2 py-3 text-subtle-foreground">Esperando FRAME_READY…</li> : null}
            {bridge.log.map((e) => {
              const arrow = (
                <span className={e.status === "rejected" ? "text-danger" : e.direction === "in" ? "text-ev-professional" : "text-primary-ink"}>
                  <span aria-hidden="true">{e.status === "rejected" ? "✕" : e.direction === "in" ? "←" : "→"}</span>
                  <span className="sr-only">{e.status === "rejected" ? "rechazado" : e.direction === "in" ? "entrante" : "saliente"}</span>
                </span>
              );
              const body = (
                <span className="min-w-0">
                  <span className={e.status === "rejected" ? "text-danger line-through decoration-danger/50" : "text-foreground"}>{e.type}</span>
                  {e.detail ? <span className="block truncate text-muted-foreground" title={e.detail}>{e.detail}</span> : null}
                  <span className="block text-subtle-foreground">{e.at}</span>
                </span>
              );
              return (
                <li key={e.id} className="pf-enter rounded-sm odd:bg-surface-2/60">
                  {e.payload ? (
                    <details className="group/ev">
                      <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr_auto] gap-x-2 px-2 py-1.5 [&::-webkit-details-marker]:hidden">
                        {arrow}
                        {body}
                        <span aria-hidden="true" className="text-subtle-foreground transition-transform duration-200 group-open/ev:rotate-90">›</span>
                      </summary>
                      <div className="px-2 pb-2">
                        {e.origin ? <p className="truncate text-subtle-foreground" title={e.origin}>origin {e.origin}</p> : null}
                        <pre className="mt-1 max-h-48 overflow-auto rounded-sm border border-border bg-background p-2 text-[0.625rem] leading-relaxed text-foreground">{e.payload}</pre>
                      </div>
                    </details>
                  ) : (
                    <div className="grid grid-cols-[auto_1fr] gap-x-2 px-2 py-1.5">
                      {arrow}
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Mensajes reales entre este host y el iframe. Despliega un evento para ver su payload. Los que llegan del iframe sin superar la validación (origin, versión o esquema) se muestran rechazados y no se procesan.
          </p>
        </details>
      </aside>
    </div>
  );
}
