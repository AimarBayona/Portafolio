/**
 * ¿Debe evitarse el movimiento? Combina la preferencia del sistema con las del Configuration
 * Center (atributos data-* que aplica el script sin destello). Sólo cliente.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  const d = document.documentElement.dataset;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || d["motion"] === "off" || d["reduceMotion"] === "always";
}

/**
 * Efectos decorativos de JavaScript (desencriptado de títulos) desactivados: sólo corren con
 * efectos «Completos». La luz bajo el puntero sigue activa con «Sutiles» (PointerSpotlight).
 * También dentro de un iframe del propio sitio (vistas previas): ahí sólo importa el resultado.
 */
export function decorativeEffectsOff(): boolean {
  if (typeof window === "undefined") return true;
  const d = document.documentElement.dataset;
  return prefersReducedMotion() || d["effects"] !== "full" || d["reading"] === "on" || "embedded" in d;
}
