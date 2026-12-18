import { HOST_DEV_ORIGIN, detectParentOrigin, parseOriginList, resolveHostOrigin, type PortfolioFrameId } from "./frames";
import {
  PORTFOLIO_CHANNEL,
  MAX_TRAIL,
  PORTFOLIO_MESSAGE_VERSION,
  createMessage,
  explainHostToFrameRejection,
  isHostToFrameMessage,
  truncate,
  type FrameNavMode,
  type FrameSection,
  type FrameToHostPayload,
  type ProbeKind,
  type RouteCrumb,
} from "./messages";
import type { RecordSyncStatus, SharedRecord } from "./records";
import { applySettingsToElement, type FrameAppearance } from "./settings";
import type { PaletteSeed } from "./palette";
import { applyPortfolioTheme, getSystemTheme, type ThemeMode, type ThemePalette } from "./theme";

export type ConnectToHostOptions = {
  frameId: PortfolioFrameId;
  /** Secciones navegables que el host puede mostrar en su propia navegación. */
  sections: FrameSection[];
  /** `"frame"`: el frame dibuja su propia navegación (el host oculta la suya). */
  nav?: FrameNavMode;
  /**
   * Orígenes del host autorizados: uno o varios separados por comas (p. ej. producción y
   * dominio personalizado). Por defecto `HOST_DEV_ORIGIN`. Nunca se usa `*`.
   */
  hostOrigin?: string | readonly string[];
  /** El host solicita mostrar una sección. El frame decide cómo navegar. */
  onNavigate?: (section: string, path?: string) => void;
  /** Tema aplicado. `palette` llega sólo si el host la envía (hosts v2 previos no lo hacen). */
  onTheme?: (theme: ThemeMode, palette?: ThemePalette, custom?: PaletteSeed, appearance?: FrameAppearance) => void;
  onConnectionChange?: (connected: boolean) => void;
  /** Estado del registro compartido que difunde el host (records.ts). */
  onRecord?: (state: RecordState) => void;
  /** Ventana a observar (inyectable para tests). */
  win?: Window;
  /** Intervalo de reintento de FRAME_READY hasta recibir HOST_READY. */
  retryMs?: number;
  maxRetries?: number;
};

export type HostConnection = {
  /** `true` cuando la app corre dentro de un iframe. */
  readonly embedded: boolean;
  /** Origen del host con el que se habla, o `null` si el padre no está autorizado. */
  readonly hostOrigin: string | null;
  isConnected(): boolean;
  /** Sección actual; `detail` añade la ruta profunda y sus migas (hosts previos lo ignoran). */
  reportRoute(section: string, detail?: RouteDetail): void;
  reportInteraction(action: string, detail?: string): void;
  reportError(error: unknown, fatal?: boolean): void;
  /**
   * Propone un cambio del registro compartido editado sobre `baseRevision`. Devuelve `false`
   * si no hay conexión con el host (el frame debe conservar el cambio como pendiente).
   */
  pushRecord(record: Record<string, unknown>, baseRevision: number): boolean;
  disconnect(): void;
};

export type RouteDetail = { path: string; trail: RouteCrumb[] };

export type RecordState = { record: SharedRecord; revision: number; status: RecordSyncStatus; reasons: string[] };

export function errorToMessage(error: unknown): string {
  if (error instanceof Error) return truncate(error.message);
  if (typeof error === "string") return truncate(error);
  return "Error desconocido";
}

/**
 * Conecta un microfrontend con el host.
 *
 * - Handshake idempotente: reenvía FRAME_READY hasta recibir HOST_READY (evita la carrera
 *   "el frame habla antes de que el host escuche").
 * - Valida `origin`, `source` (=== window.parent) y esquema de cada mensaje.
 * - Reporta altura (ResizeObserver + rAF, sólo cuando cambia), ruta, errores e interacciones.
 * - Fuera de un iframe funciona en modo standalone aplicando el tema del sistema.
 * - `disconnect()` libera todos los listeners, observers y timers.
 */
export function connectToHost(options: ConnectToHostOptions): HostConnection {
  const win = options.win ?? window;
  const embedded = win.parent !== win;
  const configured = parseOriginList(options.hostOrigin);
  const allowed = configured.length ? configured : [HOST_DEV_ORIGIN];
  const detected = embedded ? detectParentOrigin(win) : null;
  const hostOrigin = embedded ? resolveHostOrigin(allowed, detected) : null;
  if (embedded && !hostOrigin) {
    // Fallo de configuración visible: sin esto el frame calla y el host sólo ve un timeout.
    console.error(
      `[portfolio:${options.frameId}] El origen del host ${detected ?? "(desconocido)"} no está autorizado. ` +
        `Orígenes permitidos: ${allowed.join(", ")}. Configura VITE_PORTFOLIO_HOST_ORIGIN / PORTFOLIO_HOST_ORIGIN en el build.`,
    );
  }
  const { frameId } = options;
  const retryMs = options.retryMs ?? 400;
  const maxRetries = options.maxRetries ?? 25;

  let connected = false;
  let disposed = false;
  let lastHeight = -1;
  let lastRoute: { section: string; detail?: RouteDetail } | null = null;
  const routePayload = (r: { section: string; detail?: RouteDetail }): FrameToHostPayload => ({
    type: "ROUTE",
    frameId,
    section: r.section,
    ...(r.detail ? { path: r.detail.path } : {}),
    // Sin migas (p. ej. en el inicio del frame) se omite: el contrato exige de 1 a MAX_TRAIL.
    ...(r.detail?.trail.length ? { trail: r.detail.trail.slice(0, MAX_TRAIL) } : {}),
  });
  let rafId = 0;
  let retries = 0;
  let retryTimer: ReturnType<typeof setInterval> | undefined;
  const cleanups: Array<() => void> = [];

  const post = (payload: FrameToHostPayload) => {
    if (!hostOrigin || disposed) return;
    win.parent.postMessage(createMessage(payload), hostOrigin);
  };

  const setConnected = (value: boolean) => {
    if (connected === value) return;
    connected = value;
    options.onConnectionChange?.(value);
  };

  const setTheme = (theme: ThemeMode, palette?: ThemePalette, custom?: PaletteSeed, appearance?: FrameAppearance) => {
    applyPortfolioTheme(theme, palette, custom);
    // Apariencia del host (densidad, radios, movimiento…): mismos atributos data-* que en el host.
    if (appearance && win.document?.documentElement) applySettingsToElement(win.document.documentElement, appearance);
    options.onTheme?.(theme, palette, custom, appearance);
  };

  /** Envía un objeto arbitrario (sólo sondas de diagnóstico que emiten mensajes inválidos a propósito). */
  const postRaw = (data: Record<string, unknown>) => {
    if (!hostOrigin || disposed) return;
    win.parent.postMessage({ v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, frameId, ...data }, hostOrigin);
  };

  const runProbe = (probe: ProbeKind, nonce: number) => {
    const result = (ok: boolean, detail: string) => post({ type: "PROBE_RESULT", frameId, probe, nonce, ok, detail: truncate(detail, 300) });
    switch (probe) {
      case "state": {
        const d = win.document.documentElement.dataset;
        const keys = ["theme", "palette", "density", "radius", "shadow", "motion", "contrast", "textScale", "font"];
        result(true, keys.map((k) => `${k}=${d[k] ?? "—"}`).join(" "));
        break;
      }
      case "emit-invalid-schema":
        postRaw({ type: "RESIZE", height: -1 });
        result(true, "Emitido RESIZE con height=-1 (fuera de rango)");
        break;
      case "emit-bad-version":
        postRaw({ type: "ROUTE", section: "overview", v: 1 });
        result(true, "Emitido ROUTE con v=1");
        break;
      case "emit-unknown-type":
        postRaw({ type: "FRAME_TAKEOVER" });
        result(true, "Emitido tipo FRAME_TAKEOVER, no definido en el contrato");
        break;
      case "throw-error":
        result(true, "Se lanzará un error no capturado en el siguiente tick");
        setTimeout(() => {
          throw new Error(`Error provocado por la sonda PROBE en ${frameId}`);
        }, 0);
        break;
    }
  };

  const reportHeight = () => {
    rafId = 0;
    const doc = win.document;
    const height = Math.ceil(
      Math.max(doc.body?.scrollHeight ?? 0, doc.body?.getBoundingClientRect().height ?? 0),
    );
    if (height === lastHeight) return;
    lastHeight = height;
    post({ type: "RESIZE", frameId, height });
  };

  const scheduleHeight = () => {
    if (rafId || disposed) return;
    rafId = win.requestAnimationFrame(reportHeight);
  };

  if (!embedded) {
    setTheme(getSystemTheme());
    const media = win.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setTheme(e.matches ? "dark" : "light");
    media?.addEventListener("change", onChange);
    cleanups.push(() => media?.removeEventListener("change", onChange));
  } else if (hostOrigin) {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== hostOrigin || event.source !== win.parent) return;
      const data: unknown = event.data;
      if (!isHostToFrameMessage(data)) {
        // Sólo se informa del tráfico del canal del portafolio (el resto no es asunto del contrato).
        const reason = explainHostToFrameRejection(data);
        const received = typeof (data as { type?: unknown })?.type === "string" ? String((data as { type: string }).type) : "desconocido";
        if (reason) post({ type: "FRAME_REJECTED", frameId, received: truncate(received, 40), reason: truncate(reason, 200) });
        return;
      }

      switch (data.type) {
        case "HOST_READY":
          if (data.frameId !== frameId) return;
          if (retryTimer) clearInterval(retryTimer);
          retryTimer = undefined;
          setTheme(data.theme, data.palette, data.custom, data.appearance);
          setConnected(true);
          // Tras el handshake, el host necesita el estado actual completo.
          lastHeight = -1;
          scheduleHeight();
          if (lastRoute) post(routePayload(lastRoute));
          break;
        case "THEME":
          setTheme(data.theme, data.palette, data.custom, data.appearance);
          break;
        case "NAVIGATE":
          if (data.path) options.onNavigate?.(data.section, data.path);
          else options.onNavigate?.(data.section);
          break;
        case "FRAME_PING":
          if (data.frameId !== frameId) return;
          post({ type: "FRAME_PONG", frameId, nonce: data.nonce });
          break;
        case "PROBE":
          if (data.frameId !== frameId) return;
          runProbe(data.probe, data.nonce);
          break;
        case "RECORD_STATE":
          if (data.frameId !== frameId) return;
          options.onRecord?.({ record: data.record, revision: data.revision, status: data.status, reasons: data.reasons ?? [] });
          break;
      }
    };
    win.addEventListener("message", onMessage);
    cleanups.push(() => win.removeEventListener("message", onMessage));

    const announce = () => {
      if (connected || retries >= maxRetries) {
        if (retryTimer) clearInterval(retryTimer);
        retryTimer = undefined;
        return;
      }
      retries += 1;
      post({ type: "FRAME_READY", frameId, sections: options.sections, ...(options.nav ? { nav: options.nav } : {}) });
    };
    announce();
    retryTimer = setInterval(announce, retryMs);
    cleanups.push(() => retryTimer && clearInterval(retryTimer));

    const RO = (win as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    if (typeof RO === "function" && win.document.body) {
      const observer = new RO(scheduleHeight);
      observer.observe(win.document.body);
      cleanups.push(() => observer.disconnect());
    }
    scheduleHeight();

    const onError = (event: ErrorEvent) => post({ type: "FRAME_ERROR", frameId, message: errorToMessage(event.error ?? event.message), fatal: false });
    const onRejection = (event: PromiseRejectionEvent) => post({ type: "FRAME_ERROR", frameId, message: errorToMessage(event.reason), fatal: false });
    win.addEventListener("error", onError);
    win.addEventListener("unhandledrejection", onRejection);
    cleanups.push(() => {
      win.removeEventListener("error", onError);
      win.removeEventListener("unhandledrejection", onRejection);
    });

    // Descarga del documento (recarga, navegación del iframe): el host lo sabe al instante.
    const onPageHide = () => post({ type: "FRAME_DISCONNECT", frameId, reason: "pagehide" });
    win.addEventListener("pagehide", onPageHide);
    cleanups.push(() => win.removeEventListener("pagehide", onPageHide));
  }

  return {
    embedded,
    hostOrigin,
    isConnected: () => connected,
    reportRoute(section, detail) {
      const next = { section, ...(detail ? { detail } : {}) };
      if (lastRoute && JSON.stringify(lastRoute) === JSON.stringify(next)) return;
      lastRoute = next;
      if (connected) post(routePayload(next));
    },
    reportInteraction(action, detail) {
      if (connected) post({ type: "INTERACTION", frameId, action: truncate(action, 80), ...(detail ? { detail: truncate(detail, 200) } : {}) });
    },
    reportError(error, fatal = false) {
      post({ type: "FRAME_ERROR", frameId, message: errorToMessage(error), fatal });
    },
    pushRecord(record, baseRevision) {
      if (!connected) return false;
      post({ type: "RECORD_PUSH", frameId, record, baseRevision });
      return true;
    },
    disconnect() {
      if (disposed) return;
      disposed = true;
      if (rafId) win.cancelAnimationFrame(rafId);
      cleanups.splice(0).forEach((fn) => fn());
      setConnected(false);
    },
  };
}
