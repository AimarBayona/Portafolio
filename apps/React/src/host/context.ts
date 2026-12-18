import type { RecordState, RouteDetail } from "@portfolio/contracts";
import { createContext, use } from "react";

export type HostContextValue = {
  embedded: boolean;
  connected: boolean;
  /** Informa al host de la ubicación actual (sección de primer nivel + ruta y migas). */
  reportRoute: (section: string, detail: RouteDetail) => void;
  reportInteraction: (action: string, detail?: string) => void;
  reportError: (error: unknown) => void;
  /** Último estado del registro compartido recibido del host (RECORD_STATE). */
  record: RecordState | null;
  /** Propone un cambio al host; `false` si no hay conexión. */
  pushRecord: (record: Record<string, unknown>, baseRevision: number) => boolean;
  /** Origen del portafolio (para «Volver al portafolio» en modo independiente). */
  portfolioUrl: string | null;
};

export const HostContext = createContext<HostContextValue | null>(null);

export function useHost(): HostContextValue {
  const ctx = use(HostContext);
  if (!ctx) throw new Error("useHost requiere <HostProvider>");
  return ctx;
}
