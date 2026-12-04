import { connectToHost, type HostConnection } from "@portfolio/contracts";
import { createContext } from "svelte";

export const SECTIONS = [
  { id: "overview", label: "Visión general" },
  { id: "cases", label: "Casos técnicos" },
  { id: "architecture", label: "Arquitectura" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
const isSection = (v: string): v is SectionId => SECTIONS.some((s) => s.id === v);

/**
 * Estado del host como clase con runes: los campos $state son reactivos allí donde se lean,
 * sin stores ni suscripciones manuales. El reporte de ruta ocurre en el setter (un solo punto).
 */
export class HostState {
  #section = $state<SectionId>("overview");
  connected = $state(false);
  readonly embedded: boolean;
  readonly #connection: HostConnection;

  constructor() {
    this.#connection = connectToHost({
      frameId: "svelte",
      sections: SECTIONS.map((s) => ({ ...s })),
      hostOrigin: import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN,
      onNavigate: (target) => {
        if (isSection(target)) this.section = target;
      },
      onConnectionChange: (v) => (this.connected = v),
    });
    this.embedded = this.#connection.embedded;
    this.#connection.reportRoute(this.#section);
  }

  get section(): SectionId {
    return this.#section;
  }

  set section(next: SectionId) {
    if (next === this.#section) return;
    this.#section = next;
    this.#connection.reportRoute(next);
  }

  reportInteraction(action: string, detail?: string) {
    this.#connection.reportInteraction(action, detail);
  }

  reportError(error: unknown) {
    this.#connection.reportError(error, false);
  }

  disconnect() {
    this.#connection.disconnect();
  }
}

export const [getHost, setHost] = createContext<HostState>();
