"use client";

import {
  PORTFOLIO_CHANNEL,
  PORTFOLIO_MESSAGE_VERSION,
  createMessage,
  isFramePath,
  postToFrame,
  readFrameMessage,
  sectionOfPath,
  toOrigin,
  type FrameAppearance,
  type FrameNavMode,
  type FrameSection,
  type RouteCrumb,
  type PaletteSeed,
  type ProbeKind,
  type PortfolioFrameId,
  type ThemeMode,
  type ThemePalette,
} from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FRAME_HANDSHAKE_TIMEOUT_MS, FRAME_HEARTBEAT_MS } from "@/config/site";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * connecting → connected (handshake FRAME_READY válido; nunca por el `load` del iframe)
 * connected → disconnected (FRAME_DISCONNECT o latido perdido) → connected (nuevo FRAME_READY)
 * connecting → error (timeout de handshake o FRAME_ERROR fatal) → retry
 */
export type FrameStatus = "connecting" | "connected" | "disconnected" | "error";
export type LogEntry = {
  id: number;
  at: string;
  direction: "in" | "out";
  type: string;
  detail?: string;
  /**
   * `rejected`: llegó del iframe pero no superó la validación (origin, versión o esquema).
   * `invalid`: el host lo envió malformado a propósito (Control Center) para probar al frame.
   * `simulated`: efecto de una simulación local (partición, descarga), no un mensaje del frame.
   */
  status: "ok" | "rejected" | "local" | "invalid" | "simulated";
  /** Payload tal como viajó (JSON), para el inspector. */
  payload?: string;
  origin?: string;
};

const MAX_LOG = 120;

/** Métricas medidas en este navegador para un frame (nada estimado). */
export type BridgeMetrics = {
  /** ms desde el inicio del intento hasta el primer FRAME_READY válido. */
  handshakeMs: number | null;
  /** ms del último FRAME_PING → FRAME_PONG. */
  rttMs: number | null;
  received: number;
  sent: number;
  rejected: number;
  /** Mensajes del frame descartados por la partición simulada. */
  dropped: number;
  /** Mensajes del host que el frame informó como inválidos (FRAME_REJECTED). */
  rejectedByFrame: number;
  lastMessageAt: number | null;
};

const EMPTY_METRICS: BridgeMetrics = { handshakeMs: null, rttMs: null, received: 0, sent: 0, rejected: 0, dropped: 0, rejectedByFrame: 0, lastMessageAt: null };

const stamp = () => {
  const d = new Date();
  return `${d.toLocaleTimeString("es-CO", { hour12: false })}.${String(d.getMilliseconds()).padStart(3, "0")}`;
};

const json = (data: unknown) => {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
};

/** NAVIGATE para una sección o una ruta profunda: `path` sólo viaja si añade profundidad. */
function navigateMessage(location: string) {
  const section = sectionOfPath(location);
  return { type: "NAVIGATE" as const, section, ...(location !== section ? { path: location } : {}) };
}

/** Motivo de rechazo de un mensaje que sí procede del iframe (mismo `source`). */
function rejection(event: MessageEvent, expectedOrigin: string): string {
  if (event.origin !== expectedOrigin) return `origin no autorizado (${event.origin})`;
  const d = event.data as Record<string, unknown> | null;
  if (!d || typeof d !== "object") return "payload no es un objeto";
  if (d["channel"] !== PORTFOLIO_CHANNEL) return "canal desconocido";
  if (d["v"] !== PORTFOLIO_MESSAGE_VERSION) return `versión de protocolo incompatible (v${String(d["v"])})`;
  return "esquema inválido";
}

type Options = {
  frameId: PortfolioFrameId;
  src: string;
  theme: ThemeMode;
  palette: ThemePalette;
  /** Semilla de la paleta personalizada (sólo con palette = "custom"). */
  custom?: PaletteSeed;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  /** Sección solicitada al abrir (p. ej. desde el hash de la URL). */
  initialSection?: string;
  /** Preferencias visuales del Configuration Center que viajan en THEME/HOST_READY. */
  appearance?: FrameAppearance;
  /** Límite del handshake (por defecto FRAME_HANDSHAKE_TIMEOUT_MS). */
  handshakeTimeoutMs?: number;
  /** Refleja la sección activa en el hash de la URL (sólo la página del laboratorio). */
  syncHash?: boolean;
  /** Propuesta de cambio del registro compartido (página de intercambio Angular ↔ React). */
  onRecordPush?: (push: { frameId: PortfolioFrameId; record: Record<string, unknown>; baseRevision: number }) => void;
  /**
   * Ubicación anunciada por el frame (ROUTE): la ruta profunda si el frame la envía, si no la
   * sección. El Workspace la usa para su historial atrás/adelante.
   */
  onRoute?: (location: string, route: FrameRoute) => void;
};

/** Ubicación actual del frame: sección, ruta profunda y migas (si el frame las envía). */
export type FrameRoute = { section: string; path: string; trail: RouteCrumb[] };

/**
 * Puente host ↔ frame. Encapsula el ciclo de vida de un microfrontend:
 * ver `FrameStatus`. Cada iframe tiene su propio puente: un fallo no afecta a los demás.
 */
export function useFrameBridge({ frameId, src, theme, palette, custom, iframeRef, initialSection, appearance, handshakeTimeoutMs = FRAME_HANDSHAKE_TIMEOUT_MS, syncHash = true, onRecordPush, onRoute }: Options) {
  const origin = toOrigin(src) ?? src;
  const [status, setStatus] = useState<FrameStatus>("connecting");
  const [attempt, setAttempt] = useState(0);
  const [height, setHeight] = useState<number | null>(null);
  const [sections, setSections] = useState<FrameSection[]>([]);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [route, setRoute] = useState<FrameRoute | null>(null);
  /** `"frame"`: el frame dibuja su propia navegación (FRAME_READY.nav). */
  const [nav, setNav] = useState<FrameNavMode | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [metrics, setMetrics] = useState<BridgeMetrics>(EMPTY_METRICS);
  const [partitioned, setPartitioned] = useState(false);

  const seq = useRef(0);
  const themeRef = useRef<{ theme: ThemeMode; palette: ThemePalette; custom?: PaletteSeed }>({ theme, palette, ...(palette === "custom" && custom ? { custom } : {}) });
  const pendingSection = useRef(initialSection);
  const readyRef = useRef(false);
  /** El frame soporta latido (contestó al menos un FRAME_PONG). */
  const heartbeatRef = useRef(false);
  const lastPongRef = useRef(0);
  const nonceRef = useRef(0);
  const pingSentAt = useRef(new Map<number, number>());
  const attemptStartedAt = useRef(0);
  const partitionRef = useRef(false);
  const appearanceRef = useRef(appearance);
  const recordPushRef = useRef(onRecordPush);
  const routeRef = useRef(onRoute);
  useEffect(() => {
    recordPushRef.current = onRecordPush;
    routeRef.current = onRoute;
  }, [onRecordPush, onRoute]);

  const bump = useCallback((patch: (m: BridgeMetrics) => Partial<BridgeMetrics>) => setMetrics((m) => ({ ...m, ...patch(m) })), []);

  const addLog = useCallback((direction: LogEntry["direction"], type: string, detail?: string, extra?: Pick<LogEntry, "status" | "payload" | "origin">) => {
    const entry: LogEntry = { id: ++seq.current, at: stamp(), direction, type, detail, status: "local", ...extra };
    setLog((prev) => [entry, ...prev].slice(0, MAX_LOG));
  }, []);

  /** Registra un mensaje entrante válido con su payload real. */
  const logIn = useCallback(
    (event: MessageEvent, type: string, detail?: string) => addLog("in", type, detail, { status: "ok", payload: json(event.data), origin: event.origin }),
    [addLog],
  );

  /** Contenido de tema + apariencia de HOST_READY/THEME. */
  const themePayload = useCallback(() => ({ ...themeRef.current, ...(appearanceRef.current ? { appearance: appearanceRef.current } : {}) }), []);

  const send = useCallback(
    (payload: Parameters<typeof postToFrame>[1]) => {
      const ok = postToFrame(iframeRef.current?.contentWindow, payload, origin);
      if (ok) bump((m) => ({ sent: m.sent + 1 }));
      if (ok)
        addLog("out", payload.type, "theme" in payload ? [payload.theme, payload.palette].filter(Boolean).join(" · ") : "section" in payload ? payload.section : payload.type === "RECORD_STATE" ? `${payload.status} · revisión ${payload.revision}` : undefined, {
          status: "ok",
          payload: json(createMessage(payload)),
          origin,
        });
    },
    [iframeRef, origin, addLog, bump],
  );

  // Escucha de mensajes + timeout de handshake. Se reinicia en cada intento.
  useEffect(() => {
    readyRef.current = false;
    heartbeatRef.current = false;
    attemptStartedAt.current = performance.now();
    const timer = window.setTimeout(() => {
      if (!readyRef.current) {
        setStatus("error");
        setLastError(
          `${origin} no completó el handshake en ${handshakeTimeoutMs / 1000}s. ` +
            `Causas habituales: la app no está en ejecución, o fue compilada sin autorizar este origen (${window.location.origin}) ` +
            `en VITE_PORTFOLIO_HOST_ORIGIN / PORTFOLIO_HOST_ORIGIN.`,
        );
        addLog("in", "TIMEOUT", `${handshakeTimeoutMs / 1000}s sin FRAME_READY${partitionRef.current ? " (partición simulada activa)" : ""}`);
      }
    }, handshakeTimeoutMs);

    // Latido: sólo se vigila cuando el frame demostró soportarlo (compatibilidad con frames v2 previos).
    const heartbeat = window.setInterval(() => {
      if (!readyRef.current) return;
      if (heartbeatRef.current && Date.now() - lastPongRef.current > FRAME_HEARTBEAT_MS * 2.5) {
        readyRef.current = false;
        setStatus("disconnected");
        setLastError(`${origin} dejó de responder al latido (FRAME_PING).`);
        addLog("in", "DISCONNECTED", "latido perdido");
        return;
      }
      const nonce = ++nonceRef.current;
      pingSentAt.current.set(nonce, performance.now());
      if (pingSentAt.current.size > 20) pingSentAt.current.delete(pingSentAt.current.keys().next().value!);
      postToFrame(iframeRef.current?.contentWindow, { type: "FRAME_PING", frameId, nonce }, origin);
    }, FRAME_HEARTBEAT_MS);

    const onMessage = (event: MessageEvent) => {
      const source = iframeRef.current?.contentWindow;
      // Partición simulada: el mensaje existe, pero el host actúa como si no hubiera llegado.
      if (partitionRef.current && source && event.source === source) {
        bump((m) => ({ dropped: m.dropped + 1 }));
        return;
      }
      const msg = readFrameMessage(event, { origin, source, frameId });
      if (!msg) {
        // Sólo se registra lo que procede de este iframe: el resto de la página no es asunto del bus.
        if (source && event.source === source) {
          const d = event.data as { type?: unknown } | null;
          bump((m) => ({ rejected: m.rejected + 1, lastMessageAt: Date.now() }));
          addLog("in", typeof d?.type === "string" ? d.type : "MENSAJE", rejection(event, origin), { status: "rejected", payload: json(event.data), origin: event.origin });
        }
        return;
      }
      bump((m) => ({ received: m.received + 1, lastMessageAt: Date.now() }));
      switch (msg.type) {
        case "FRAME_READY": {
          // Idempotente: el frame reintenta hasta recibir HOST_READY; respondemos siempre.
          const first = !readyRef.current;
          readyRef.current = true;
          window.clearTimeout(timer);
          if (first) {
            const ms = Math.round(performance.now() - attemptStartedAt.current);
            bump(() => ({ handshakeMs: ms }));
            logIn(event, "FRAME_READY", `${msg.sections.length} secciones · ${ms} ms`);
          }
          setSections(msg.sections);
          setNav(msg.nav ?? null);
          setStatus("connected");
          setLastError(null);
          send({ type: "HOST_READY", frameId, ...themePayload() });
          const target = pendingSection.current;
          if (target && msg.sections.some((s) => s.id === sectionOfPath(target))) send(navigateMessage(target));
          pendingSection.current = undefined;
          break;
        }
        case "RESIZE":
          setHeight(msg.height);
          break;
        case "ROUTE": {
          const location = msg.path ?? msg.section;
          setActiveSection(msg.section);
          setRoute({ section: msg.section, path: location, trail: msg.trail ?? [] });
          logIn(event, "ROUTE", location);
          routeRef.current?.(location, { section: msg.section, path: location, trail: msg.trail ?? [] });
          // El host refleja la ubicación en su URL; el frame nunca navega al host.
          if (syncHash) window.history.replaceState(window.history.state, "", `#${location}`);
          // El iframe no tiene scroll propio: si el inicio quedó fuera de vista, el host lo trae.
          if (syncHash) {
            const el = iframeRef.current;
            if (el && el.getBoundingClientRect().top < 0) {
              const reduce = prefersReducedMotion();
              el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
            }
          }
          break;
        }
        case "FRAME_ERROR":
          logIn(event, msg.fatal ? "FRAME_ERROR (fatal)" : "FRAME_ERROR", msg.message);
          if (msg.fatal) {
            setStatus("error");
            setLastError(msg.message);
          }
          break;
        case "INTERACTION":
          logIn(event, "INTERACTION", msg.detail ? `${msg.action} · ${msg.detail}` : msg.action);
          break;
        case "FRAME_PONG": {
          const sentAt = pingSentAt.current.get(msg.nonce);
          if (sentAt !== undefined) {
            pingSentAt.current.delete(msg.nonce);
            const rtt = Math.round((performance.now() - sentAt) * 10) / 10;
            bump(() => ({ rttMs: rtt }));
          }
          // Sin registro por latido (inundaría el bus); sólo el primero, como prueba de vida.
          if (!heartbeatRef.current) logIn(event, "FRAME_PONG", "latido activo");
          heartbeatRef.current = true;
          lastPongRef.current = Date.now();
          break;
        }
        case "FRAME_DISCONNECT":
          readyRef.current = false;
          heartbeatRef.current = false;
          setStatus("disconnected");
          logIn(event, "FRAME_DISCONNECT", msg.reason);
          // Si el frame se recarga, volverá a anunciar FRAME_READY y se reconecta solo.
          break;
        case "PROBE_RESULT":
          logIn(event, `PROBE_RESULT · ${msg.probe}`, msg.detail);
          break;
        case "FRAME_REJECTED":
          bump((m) => ({ rejectedByFrame: m.rejectedByFrame + 1 }));
          logIn(event, "FRAME_REJECTED", `${msg.received}: ${msg.reason}`);
          break;
        case "RECORD_PUSH":
          logIn(event, "RECORD_PUSH", `sobre la revisión ${msg.baseRevision}`);
          recordPushRef.current?.({ frameId, record: msg.record, baseRevision: msg.baseRevision });
          break;
      }
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      window.clearInterval(heartbeat);
    };
  }, [attempt, origin, frameId, iframeRef, addLog, logIn, send, bump, themePayload, handshakeTimeoutMs, syncHash]);

  // Propagación de modo y paleta a un frame ya conectado. La semilla se compara por valor
  // (clave estable) para no reenviar THEME por una identidad de objeto nueva.
  const customKey = palette === "custom" && custom ? `${custom.base}${custom.ink}${custom.accent}` : "";
  const appearanceKey = appearance ? JSON.stringify(appearance) : "";
  useEffect(() => {
    const extra = customKey ? { custom: { base: customKey.slice(0, 7), ink: customKey.slice(7, 14), accent: customKey.slice(14, 21) } } : {};
    themeRef.current = { theme, palette, ...extra };
    appearanceRef.current = appearanceKey ? (JSON.parse(appearanceKey) as FrameAppearance) : undefined;
    if (readyRef.current) send({ type: "THEME", ...themePayload() });
  }, [theme, palette, customKey, appearanceKey, send, themePayload]);

  /** Acepta una sección (`state`) o una ruta profunda (`state/zustand`). */
  const navigate = useCallback(
    (location: string) => {
      if (!isFramePath(location)) return;
      if (readyRef.current) send(navigateMessage(location));
      else pendingSection.current = location;
    },
    [send],
  );

  // Deep links: cambios manuales del hash (o enlaces #seccion/demo) se traducen en NAVIGATE.
  // `history.replaceState` (usado al recibir ROUTE) no dispara hashchange: no hay bucle.
  useEffect(() => {
    if (!syncHash) return;
    const onHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (isFramePath(hash)) navigate(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [navigate, syncHash]);

  const retry = useCallback(() => {
    pendingSection.current = activeSection ?? pendingSection.current;
    setStatus("connecting");
    setLastError(null);
    setHeight(null);
    addLog("out", "RETRY", `intento ${attempt + 2}`);
    setAttempt((a) => a + 1);
  }, [activeSection, attempt, addLog]);

  /** Sonda de diagnóstico real: el frame responde PROBE_RESULT (y, según la sonda, emite algo más). */
  const probe = useCallback(
    (kind: ProbeKind) => {
      if (!readyRef.current) return false;
      send({ type: "PROBE", frameId, probe: kind, nonce: ++nonceRef.current });
      return true;
    },
    [send, frameId],
  );

  /**
   * Envía un objeto arbitrario al frame (sin pasar por createMessage) para comprobar que el
   * frame rechaza mensajes del host que no cumplen el contrato (responde FRAME_REJECTED).
   */
  const sendRaw = useCallback(
    (data: unknown, label: string) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return false;
      win.postMessage(data, origin);
      bump((m) => ({ sent: m.sent + 1 }));
      addLog("out", label, "enviado sin validar (prueba de contrato)", { status: "invalid", payload: json(data), origin });
      return true;
    },
    [iframeRef, origin, addLog, bump],
  );

  /** Partición de red simulada en el host: los mensajes del frame se descartan al llegar. */
  const setPartition = useCallback(
    (on: boolean) => {
      partitionRef.current = on;
      setPartitioned(on);
      addLog("in", on ? "PARTICIÓN ON" : "PARTICIÓN OFF", on ? "simulación: el host descarta lo que envía el frame" : "el host vuelve a procesar mensajes", { status: "simulated" });
    },
    [addLog],
  );

  /** Descarga el documento del iframe (about:blank): el frame emite FRAME_DISCONNECT real en pagehide. */
  const unload = useCallback(() => {
    const el = iframeRef.current;
    if (!el) return;
    addLog("out", "UNLOAD", "iframe → about:blank", { status: "simulated" });
    el.src = "about:blank";
  }, [iframeRef, addLog]);

  const clearLog = useCallback(() => setLog([]), []);

  return { status, attempt, height, sections, activeSection, route, nav, lastError, log, metrics, partitioned, navigate, retry, probe, send, sendRaw, setPartition, unload, clearLog, origin };
}
