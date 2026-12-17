/**
 * Servicio SIMULADO (no hay red): latencia artificial y fallos programables desde la UI.
 * Sirve para ejercitar estados de carga, vacío, error y reintento de forma reproducible.
 */
export type Deployment = { id: string; service: string; version: string };

export const faults = { failNext: 0, empty: false };

const DATA: Deployment[] = [
  { id: "d1", service: "api-gateway", version: "2.3.1" },
  { id: "d2", service: "auth", version: "1.8.0" },
  { id: "d3", service: "catalog", version: "4.0.2" },
];

export function fetchDeployments(signal: AbortSignal): Promise<Deployment[]> {
  return new Promise((resolve, reject) => {
    const latency = 350 + Math.round(Math.random() * 250);
    const id = setTimeout(() => {
      if (faults.failNext > 0) {
        faults.failNext -= 1;
        reject(new Error("503 Service Unavailable (simulado)"));
        return;
      }
      resolve(faults.empty ? [] : DATA);
    }, latency);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
