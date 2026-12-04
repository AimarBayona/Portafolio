import { createContext, use } from "react";

export const SECTIONS = [
  { id: "overview", label: "Visión general" },
  { id: "cases", label: "Casos técnicos" },
  { id: "architecture", label: "Arquitectura" },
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
};

export const HostContext = createContext<HostContextValue | null>(null);

export function useHost(): HostContextValue {
  const ctx = use(HostContext);
  if (!ctx) throw new Error("useHost requiere <HostProvider>");
  return ctx;
}
