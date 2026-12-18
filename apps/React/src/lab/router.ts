import { useSyncExternalStore } from "react";

/**
 * Router por hash (`#/area/demo`). Se eligió hash y no History API porque el proyecto de
 * Vercel sirve un SPA estático sin reescrituras: así los enlaces profundos funcionan al
 * recargar sin tocar la configuración del despliegue. Acepta también el formato antiguo
 * `#area` (enlaces previos y hosts que aún envían sólo la sección).
 */
const SEGMENT = /^[a-z0-9-]{1,40}$/;

/** Ruta normalizada sin barras iniciales/finales: "" (inicio), "state" o "performance/bench". */
export function parseHash(hash: string): string {
  const raw = hash.replace(/^#\/?/, "").replace(/\/+$/, "");
  if (!raw) return "";
  const parts = raw.split("/");
  return parts.length <= 4 && parts.every((p) => SEGMENT.test(p)) ? parts.join("/") : `!${raw.slice(0, 120)}`;
}

/** `true` si el hash no es una ruta con formato válido (se muestra «no encontrado»). */
export const isMalformed = (path: string) => path.startsWith("!");

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function useHashPath(): string {
  return useSyncExternalStore(
    subscribe,
    () => parseHash(window.location.hash),
    () => "",
  );
}

/** Navega añadiendo una entrada al historial (atrás/adelante del navegador funcionan). */
export function navigate(path: string) {
  const next = path ? `#/${path}` : "#/";
  if (window.location.hash !== next) window.location.hash = next;
}

export const hrefFor = (path: string) => (path ? `#/${path}` : "#/");
