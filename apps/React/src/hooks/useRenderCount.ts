import { useEffect, useRef } from "react";

/**
 * Cuenta renders confirmados (commits) sin provocar renders adicionales: el contador se
 * escribe directamente en el nodo DOM recibido. Útil para visualizar el efecto de memo.
 */
export function useRenderCount<T extends HTMLElement>() {
  const count = useRef(0);
  const ref = useRef<T>(null);
  useEffect(() => {
    count.current += 1;
    if (ref.current) ref.current.textContent = String(count.current);
  });
  return ref;
}
