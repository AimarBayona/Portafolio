"use client";

import { postToFrame, readFrameMessage, toOrigin, type FrameSection, type PaletteSeed, type PortfolioFrameId, type ThemeMode, type ThemePalette } from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FRAME_HANDSHAKE_TIMEOUT_MS, FRAME_HEARTBEAT_MS } from "@/config/site";

/**
 * connecting → connected (handshake FRAME_READY válido; nunca por el `load` del iframe)
 * connected → disconnected (FRAME_DISCONNECT o latido perdido) → connected (nuevo FRAME_READY)
 * connecting → error (timeout de handshake o FRAME_ERROR fatal) → retry
 */
export type FrameStatus = "connecting" | "connected" | "disconnected" | "error";
export type LogEntry = { id: number; at: string; direction: "in" | "out"; type: string; detail?: string };

const MAX_LOG = 40;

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

  const addLog = useCallback((direction: LogEntry["direction"], type: string, detail?: string) => {
    const entry: LogEntry = { id: ++seq.current, at: new Date().toLocaleTimeString("es-CO", { hour12: false }), direction, type, detail };
    setLog((prev) => [entry, ...prev].slice(0, MAX_LOG));
  }, []);

  const send = useCallback(
    (payload: Parameters<typeof postToFrame>[1]) => {
      const ok = postToFrame(iframeRef.current?.contentWindow, payload, origin);
      if (ok) addLog("out", payload.type, "theme" in payload ? [payload.theme, payload.palette].filter(Boolean).join(" · ") : "section" in payload ? payload.section : undefined);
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
      const msg = readFrameMessage(event, { origin, source: iframeRef.current?.contentWindow, frameId });
      if (!msg) return;
      switch (msg.type) {
        case "FRAME_READY": {
          // Idempotente: el frame reintenta hasta recibir HOST_READY; respondemos siempre.
          const first = !readyRef.current;
          readyRef.current = true;
          window.clearTimeout(timer);
          if (first) addLog("in", "FRAME_READY", `${msg.sections.length} secciones`);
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
          addLog("in", "ROUTE", msg.section);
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
          addLog("in", msg.fatal ? "FRAME_ERROR (fatal)" : "FRAME_ERROR", msg.message);
          if (msg.fatal) {
            setStatus("error");
            setLastError(msg.message);
          }
          break;
        case "INTERACTION":
          addLog("in", "INTERACTION", msg.detail ? `${msg.action} · ${msg.detail}` : msg.action);
          break;
        case "FRAME_PONG": {
          // Sin registro por latido (inundaría el bus); sólo el primero, como prueba de vida.
          if (!heartbeatRef.current) addLog("in", "FRAME_PONG", "latido activo");
          heartbeatRef.current = true;
          lastPongRef.current = Date.now();
          break;
        }
        case "FRAME_DISCONNECT":
          readyRef.current = false;
          heartbeatRef.current = false;
          setStatus("disconnected");
          addLog("in", "FRAME_DISCONNECT", msg.reason);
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
  }, [attempt, origin, frameId, iframeRef, addLog, send]);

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
