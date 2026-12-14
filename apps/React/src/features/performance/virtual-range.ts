/**
 * Cálculo puro de la ventana visible de una lista con altura de fila fija (testeable sin DOM).
 * Devuelve el rango [first, last) de índices a montar, con `overscan` filas extra por lado.
 */
export function visibleRange(scrollTop: number, viewport: number, rowHeight: number, total: number, overscan: number) {
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(total, Math.ceil((scrollTop + viewport) / rowHeight) + overscan);
  return { first, last };
}
