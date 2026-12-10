"use client";

import {
  PORTFOLIO_CHANNEL,
  PORTFOLIO_MESSAGE_VERSION,
  createMessage,
  postToFrame,
  readFrameMessage,
  toOrigin,
  type FrameSection,
  type PaletteSeed,
  type PortfolioFrameId,
  type ThemeMode,
  type ThemePalette,
} from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FRAME_HANDSHAKE_TIMEOUT_MS, FRAME_HEARTBEAT_MS } from "@/config/site";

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
  /** `rejected`: llegó del iframe pero no superó la validación (origin, versión o esquema). */
  status: "ok" | "rejected" | "local";
  /** Payload tal como viajó (JSON), para el inspector. */
  payload?: string;
  origin?: string;
};

const MAX_LOG = 60;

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
};

/**
 * Puente host ↔ frame. Encapsula el ciclo de vida de un microfrontend:
 * ver `FrameStatus`. Cada iframe tiene su propio puente: un fallo no afecta a los demás.
 */
export function useFrameBridge({ frameId, src, theme, palette, custom, iframeRef, initialSection }: Options) {
  const origin = toOrigin(src) ?? src;
  const [status, setStatus] = useState<FrameStatus>("connecting");
  const [attempt, setAttempt] = useState(0);
  const [height, setHeight] = useState<number | null>(null);
  const [sections, setSections] = useState<FrameSection[]>([]);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  const seq = useRef(0);
  const themeRef = useRef<{ theme: ThemeMode; palette: ThemePalette; custom?: PaletteSeed }>({ theme, palette, ...(palette === "custom" && custom ? { custom } : {}) });
  const pendingSection = useRef(initialSection);
  const readyRef = useRef(false);
  /** El frame soporta latido (contestó al menos un FRAME_PONG). */
  const heartbeatRef = useRef(false);
  const lastPongRef = useRef(0);
  const nonceRef = useRef(0);

  const addLog = useCallback((direction: LogEntry["direction"], type: string, detail?: string, extra?: Pick<LogEntry, "status" | "payload" | "origin">) => {
    const entry: LogEntry = { id: ++seq.current, at: stamp(), direction, type, detail, status: "local", ...extra };
    setLog((prev) => [entry, ...prev].slice(0, MAX_LOG));
  }, []);

  /** Registra un mensaje entrante válido con su payload real. */
  const logIn = useCallback(
    (event: MessageEvent, type: string, detail?: string) => addLog("in", type, detail, { status: "ok", payload: json(event.data), origin: event.origin }),
    [addLog],
  );

  const send = useCallback(
    (payload: Parameters<typeof postToFrame>[1]) => {
      const ok = postToFrame(iframeRef.current?.contentWindow, payload, origin);
      if (ok)
        addLog("out", payload.type, "theme" in payload ? [payload.theme, payload.palette].filter(Boolean).join(" · ") : "section" in payload ? payload.section : undefined, {
          status: "ok",
          payload: json(createMessage(payload)),
          origin,
        });
    },
    [iframeRef, origin, addLog],
  );

  // Escucha de mensajes + timeout de handshake. Se reinicia en cada intento.
  useEffect(() => {
    readyRef.current = false;
    heartbeatRef.current = false;
    const timer = window.setTimeout(() => {
      if (!readyRef.current) {
        setStatus("error");
        setLastError(
          `${origin} no completó el handshake en ${FRAME_HANDSHAKE_TIMEOUT_MS / 1000}s. ` +
            `Causas habituales: la app no está en ejecución, o fue compilada sin autorizar este origen (${window.location.origin}) ` +
            `en VITE_PORTFOLIO_HOST_ORIGIN / PORTFOLIO_HOST_ORIGIN.`,
        );
        addLog("in", "TIMEOUT", `${FRAME_HANDSHAKE_TIMEOUT_MS / 1000}s sin FRAME_READY`);
      }
    }, FRAME_HANDSHAKE_TIMEOUT_MS);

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
      postToFrame(iframeRef.current?.contentWindow, { type: "FRAME_PING", frameId, nonce: ++nonceRef.current }, origin);
    }, FRAME_HEARTBEAT_MS);

    const onMessage = (event: MessageEvent) => {
      const source = iframeRef.current?.contentWindow;
      const msg = readFrameMessage(event, { origin, source, frameId });
      if (!msg) {
        // Sólo se registra lo que procede de este iframe: el resto de la página no es asunto del bus.
        if (source && event.source === source) {
          const d = event.data as { type?: unknown } | null;
          addLog("in", typeof d?.type === "string" ? d.type : "MENSAJE", rejection(event, origin), { status: "rejected", payload: json(event.data), origin: event.origin });
        }
        return;
      }
      switch (msg.type) {
        case "FRAME_READY": {
          // Idempotente: el frame reintenta hasta recibir HOST_READY; respondemos siempre.
          const first = !readyRef.current;
          readyRef.current = true;
          window.clearTimeout(timer);
          if (first) logIn(event, "FRAME_READY", `${msg.sections.length} secciones`);
          setSections(msg.sections);
          setStatus("connected");
          setLastError(null);
          send({ type: "HOST_READY", frameId, ...themeRef.current });
          const target = pendingSection.current;
          if (target && msg.sections.some((s) => s.id === target)) send({ type: "NAVIGATE", section: target });
          pendingSection.current = undefined;
          break;
        }
        case "RESIZE":
          setHeight(msg.height);
          break;
        case "ROUTE":
          setActiveSection(msg.section);
          logIn(event, "ROUTE", msg.section);
          // El host refleja la sección en su URL; el frame nunca navega al host.
          window.history.replaceState(window.history.state, "", `#${msg.section}`);
          // El iframe no tiene scroll propio: si el inicio quedó fuera de vista, el host lo trae.
          {
            const el = iframeRef.current;
            if (el && el.getBoundingClientRect().top < 0) {
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
            }
          }
          break;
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
      }
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      window.clearInterval(heartbeat);
    };
  }, [attempt, origin, frameId, iframeRef, addLog, logIn, send]);

  // Propagación de modo y paleta a un frame ya conectado. La semilla se compara por valor
  // (clave estable) para no reenviar THEME por una identidad de objeto nueva.
  const customKey = palette === "custom" && custom ? `${custom.base}${custom.ink}${custom.accent}` : "";
  useEffect(() => {
    const extra = customKey ? { custom: { base: customKey.slice(0, 7), ink: customKey.slice(7, 14), accent: customKey.slice(14, 21) } } : {};
    themeRef.current = { theme, palette, ...extra };
    if (readyRef.current) send({ type: "THEME", theme, palette, ...extra });
  }, [theme, palette, customKey, send]);

  const navigate = useCallback(
    (section: string) => {
      if (readyRef.current) send({ type: "NAVIGATE", section });
      else pendingSection.current = section;
    },
    [send],
  );

  // Deep links: cambios manuales del hash (o enlaces #seccion) se traducen en NAVIGATE.
  // `history.replaceState` (usado al recibir ROUTE) no dispara hashchange: no hay bucle.
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (/^[a-z0-9-]{1,40}$/.test(hash)) navigate(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [navigate]);

  const retry = useCallback(() => {
    pendingSection.current = activeSection ?? pendingSection.current;
    setStatus("connecting");
    setLastError(null);
    setHeight(null);
    addLog("out", "RETRY", `intento ${attempt + 2}`);
    setAttempt((a) => a + 1);
  }, [activeSection, attempt, addLog]);

  return { status, attempt, height, sections, activeSection, lastError, log, navigate, retry };
}
