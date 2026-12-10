import type { ReactNode } from "react";

/**
 * Transición entre páginas: a diferencia de layout, template se vuelve a montar en cada
 * navegación, así que la entrada (opacity + transform, sin layout) se repite en cada ruta.
 * Con reduced-motion la duración es 0 (tokens).
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
