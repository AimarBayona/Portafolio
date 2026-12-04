"use client";

import { postToFrame, readFrameMessage, toOrigin, type FrameSection, type PortfolioFrameId, type ThemeMode } from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FRAME_HANDSHAKE_TIMEOUT_MS } from "@/config/site";

export type FrameStatus = "loading" | "ready" | "error";
export type LogEntry = { id: number; at: string; direction: "in" | "out"; type: string; detail?: string };

const MAX_LOG = 40;

type Options = {
  frameId: PortfolioFrameId;
  src: string;
  theme: ThemeMode;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  /** Sección solicitada al abrir (p. ej. desde el hash de la URL). */
  initialSection?: string;
};

/**
 * Puente host ↔ frame. Encapsula el ciclo de vida de un microfrontend:
 * loading → ready (handshake) → error (timeout o FRAME_ERROR fatal) → retry.
 */
export function useFrameBridge({ frameId, src, theme, iframeRef, initialSection }: Options) {
  const origin = toOrigin(src) ?? src;
  const [status, setStatus] = useState<FrameStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [height, setHeight] = useState<number | null>(null);
  const [sections, setSections] = useState<FrameSection[]>([]);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  const seq = useRef(0);
  const themeRef = useRef(theme);
  const pendingSection = useRef(initialSection);
  const readyRef = useRef(false);

  const addLog = useCallback((direction: LogEntry["direction"], type: string, detail?: string) => {
    const entry: LogEntry = { id: ++seq.current, at: new Date().toLocaleTimeString("es-CO", { hour12: false }), direction, type, detail };
    setLog((prev) => [entry, ...prev].slice(0, MAX_LOG));
  }, []);

  const send = useCallback(
    (payload: Parameters<typeof postToFrame>[1]) => {
      const ok = postToFrame(iframeRef.current?.contentWindow, payload, origin);
      if (ok) addLog("out", payload.type, "theme" in payload ? payload.theme : "section" in payload ? payload.section : undefined);
    },
    [iframeRef, origin, addLog],
  );

  // Escucha de mensajes + timeout de handshake. Se reinicia en cada intento.
  useEffect(() => {
    readyRef.current = false;
    const timer = window.setTimeout(() => {
      if (!readyRef.current) {
        setStatus("error");
        setLastError(`Sin respuesta de ${origin} en ${FRAME_HANDSHAKE_TIMEOUT_MS / 1000}s. ¿Está en ejecución el microfrontend?`);
      }
    }, FRAME_HANDSHAKE_TIMEOUT_MS);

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
          setStatus("ready");
          setLastError(null);
          send({ type: "HOST_READY", frameId, theme: themeRef.current });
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
      }
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [attempt, origin, frameId, iframeRef, addLog, send]);

  // Propagación del tema a un frame ya conectado.
  useEffect(() => {
    themeRef.current = theme;
    if (readyRef.current) send({ type: "THEME", theme });
  }, [theme, send]);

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
    setStatus("loading");
    setLastError(null);
    setHeight(null);
    addLog("out", "RETRY", `intento ${attempt + 2}`);
    setAttempt((a) => a + 1);
  }, [activeSection, attempt, addLog]);

  return { status, attempt, height, sections, activeSection, lastError, log, navigate, retry };
}
