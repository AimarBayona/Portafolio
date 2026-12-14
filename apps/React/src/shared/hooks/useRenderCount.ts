import { useEffect, useRef } from "react";

/**
 * Cuenta renders confirmados (commits) sin provocar renders adicionales: el contador se
 * escribe directamente en el nodo DOM recibido. Útil para visualizar el efecto de memo.
 * Si el nodo tiene `data-flash`, se resalta brevemente en cada commit (la animación se
 * anula con prefers-reduced-motion desde la base compartida).
 *
 * Nota: en desarrollo, StrictMode monta dos veces y el contador arranca en 2.
 */
export function useRenderCount<T extends HTMLElement>() {
  const count = useRef(0);
  const ref = useRef<T>(null);
  useEffect(() => {
    count.current += 1;
    const el = ref.current;
    if (!el) return;
    el.textContent = String(count.current);
    if (el.dataset["flash"] !== undefined) {
      el.classList.remove("lab-flash");
      void el.offsetWidth; // reinicia la animación CSS
      el.classList.add("lab-flash");
    }
  });
  return ref;
}
