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
 * Efectos decorativos (desencriptado de títulos, luz que sigue al puntero) desactivados.
 * También dentro de un iframe del propio sitio (vistas previas): ahí sólo importa el resultado.
 */
export function decorativeEffectsOff(): boolean {
  if (typeof window === "undefined") return true;
  const d = document.documentElement.dataset;
  return prefersReducedMotion() || d["effects"] === "none" || d["reading"] === "on" || "embedded" in d;
}
