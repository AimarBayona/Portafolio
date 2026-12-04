export type InspectorData = { loadedAt: string; metrics: { label: string; value: string }[] };

const LATENCY_MS = 700;

/**
 * "Servicio" de datos con latencia simulada (declarada en la UI). Las métricas son
 * lecturas reales del navegador, no valores inventados.
 */
export function fetchInspectorData(): Promise<InspectorData> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const resources = performance.getEntriesByType("resource").length;
      resolve({
        loadedAt: new Date().toLocaleTimeString("es-CO", { hour12: false }),
        metrics: [
          { label: "DOMContentLoaded", value: nav ? `${Math.round(nav.domContentLoadedEventEnd)} ms` : "n/d" },
          { label: "Recursos cargados", value: String(resources) },
          { label: "Nodos DOM", value: String(document.getElementsByTagName("*").length) },
          { label: "Latencia simulada", value: `${LATENCY_MS} ms` },
        ],
      });
    }, LATENCY_MS);
  });
}
