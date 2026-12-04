import { connectToHost, type HostConnection } from "@portfolio/contracts";
import { inject, readonly, ref, watch, type App, type InjectionKey, type Ref } from "vue";

export const SECTIONS = [
  { id: "overview", label: "Visión general" },
  { id: "cases", label: "Casos técnicos" },
  { id: "architecture", label: "Arquitectura" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
const isSection = (v: string): v is SectionId => SECTIONS.some((s) => s.id === v);

export type HostApi = {
  embedded: boolean;
  connected: Readonly<Ref<boolean>>;
  section: Ref<SectionId>;
  reportInteraction: (action: string, detail?: string) => void;
  reportError: (error: unknown) => void;
};

const HOST_KEY: InjectionKey<HostApi> = Symbol("portfolio-host");

/**
 * Plugin de Vue: crea la conexión con el host y la expone vía provide/inject.
 * La sección activa es un ref; un watcher la reporta al host (ROUTE).
 */
export function createHostPlugin() {
  return {
    install(app: App) {
      const section = ref<SectionId>("overview");
      const connected = ref(false);
      const connection: HostConnection = connectToHost({
        frameId: "vue",
        sections: SECTIONS.map((s) => ({ ...s })),
        hostOrigin: import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN,
        onNavigate: (target) => {
          if (isSection(target)) section.value = target;
        },
        onConnectionChange: (v) => (connected.value = v),
      });
      const stop = watch(section, (s) => connection.reportRoute(s), { immediate: true });

      // Errores de componentes no capturados localmente → FRAME_ERROR.
      app.config.errorHandler = (err) => {
        console.error(err);
        connection.reportError(err, false);
      };
      app.onUnmount(() => {
        stop();
        connection.disconnect();
      });

      app.provide(HOST_KEY, {
        embedded: connection.embedded,
        connected: readonly(connected),
        section,
        reportInteraction: (a, d) => connection.reportInteraction(a, d),
        reportError: (e) => connection.reportError(e, false),
      });
    },
  };
}

export function useHost(): HostApi {
  const host = inject(HOST_KEY);
  if (!host) throw new Error("useHost requiere createHostPlugin()");
  return host;
}
