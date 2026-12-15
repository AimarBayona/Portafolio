import { flushSync } from "react-dom";

/**
 * Aplica un cambio de configuración dentro de una View Transition: el navegador captura la
 * página antes y después y anima la diferencia (composición, colores, orden de tarjetas).
 *
 * `data-vt-batch` indica al ThemeProvider que aplique el tema al instante, sin abrir su propia
 * transición: dos transiciones simultáneas se cancelarían entre sí. `flushSync` garantiza que
 * React confirme el DOM (y sus efectos) dentro de la captura.
 *
 * Sin soporte, con movimiento reducido o con las transiciones desactivadas, el cambio es inmediato.
 */
export function withViewTransition(update: () => void) {
  const root = document.documentElement;
  const d = root.dataset;
  const calm =
    d["transitions"] === "off" || d["motion"] === "off" || d["reduceMotion"] === "always" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || typeof document.startViewTransition !== "function") {
    update();
    return;
  }
  root.setAttribute("data-vt-batch", "");
  const vt = document.startViewTransition(() => flushSync(update));
  void vt.finished.finally(() => root.removeAttribute("data-vt-batch"));
}
