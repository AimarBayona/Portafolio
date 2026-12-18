/**
 * Cálculo puro de la ventana visible de una lista con altura de fila fija (testeable sin DOM).
 * Devuelve el rango [first, last) de índices a montar, con `overscan` filas extra por lado.
 */
export function visibleRange(scrollTop: number, viewport: number, rowHeight: number, total: number, overscan: number) {
  // Si la lista se acorta (p. ej. al filtrar), el scrollTop guardado puede quedar más allá del
  // final: se acota al máximo posible para no calcular una ventana vacía.
  const top = Math.min(Math.max(0, scrollTop), Math.max(0, total * rowHeight - viewport));
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(total, Math.ceil((top + viewport) / rowHeight) + overscan);
  return { first, last };
}
