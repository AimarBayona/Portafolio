import type { RecordState } from "@portfolio/contracts";
import { createContext, use } from "react";

/** Secciones declaradas al host (FRAME_READY). id: /^[a-z0-9-]{1,40}$/, label ≤ 60 caracteres. */
export const SECTIONS = [
  { id: "overview", label: "Visión general" },
  { id: "components", label: "Componentes" },
  { id: "state", label: "Estado" },
  { id: "performance", label: "Rendimiento" },
  { id: "resilience", label: "Resiliencia" },
  { id: "forms", label: "Formularios" },
  { id: "architecture", label: "Arquitectura" },
  { id: "exchange", label: "Intercambio con Angular" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const isSection = (value: string): value is SectionId => SECTIONS.some((s) => s.id === value);

export type HostContextValue = {
  embedded: boolean;
  connected: boolean;
  section: SectionId;
  setSection: (section: SectionId) => void;
  reportInteraction: (action: string, detail?: string) => void;
  reportError: (error: unknown) => void;
  /** Último estado del registro compartido recibido del host (RECORD_STATE). */
  record: RecordState | null;
  /** Propone un cambio al host; `false` si no hay conexión. */
  pushRecord: (record: Record<string, unknown>, baseRevision: number) => boolean;
};

export const HostContext = createContext<HostContextValue | null>(null);

export function useHost(): HostContextValue {
  const ctx = use(HostContext);
  if (!ctx) throw new Error("useHost requiere <HostProvider>");
  return ctx;
}
