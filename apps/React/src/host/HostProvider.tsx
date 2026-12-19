import { connectToHost, isFramePath, parseOriginList, type HostConnection, type RecordState } from "@portfolio/contracts";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HOME_SECTION, SECTIONS } from "../lab/manifest";
import { navigate } from "../lab/router";
import { labSettings } from "../lab/settings/store";
import { HostContext, type HostContextValue } from "./context";

const embedded = typeof window !== "undefined" && window.parent !== window;
const portfolioUrl = parseOriginList(import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN)[0] ?? null;

/**
 * Integra la app con el host. La conexión es un sistema externo: vive en un ref y sólo
 * su estado observable (connected) pasa a React mediante callback. En StrictMode se
 * crea, se destruye y se vuelve a crear, lo que valida que `disconnect()` no deja fugas.
 *
 * La navegación interna es del frame (`nav: "frame"`): el host sólo pide ubicaciones
 * (NAVIGATE con `path`) y recibe la actual con sus migas (ROUTE).
 */
export function HostProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [record, setRecord] = useState<RecordState | null>(null);
  const connection = useRef<HostConnection | null>(null);
  // Los efectos de los hijos se ejecutan antes que los del padre: la primera ubicación llega
  // antes de que exista la conexión. Se guarda y se entrega al crearla (connectToHost la
  // reenvía tras HOST_READY).
  const pendingRoute = useRef<Parameters<HostConnection["reportRoute"]> | null>(null);

  useEffect(() => {
    const conn = connectToHost({
      frameId: "react",
      sections: SECTIONS,
      nav: "frame",
      hostOrigin: import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN,
      onNavigate: (section, path) => {
        const target = path ?? section;
        if (isFramePath(target)) navigate(target === HOME_SECTION ? "" : target);
      },
      // El host (o el sistema, fuera del portafolio) define lo heredado; la sobrescritura de
      // React se vuelve a aplicar encima en cada THEME.
      onTheme: (theme, palette, custom, appearance) => labSettings.setInherited(theme, palette, custom, appearance, embedded),
      onConnectionChange: setConnected,
      onRecord: setRecord,
    });
    connection.current = conn;
    if (pendingRoute.current) conn.reportRoute(...pendingRoute.current);
    return () => {
      conn.disconnect();
      connection.current = null;
    };
  }, []);

  // Acciones estables (leen la conexión del ref): los efectos que dependen de ellas no se
  // re-ejecutan al cambiar `connected` o `record`.
  const actions = useMemo(
    () => ({
      reportRoute: (section: string, detail: Parameters<HostContextValue["reportRoute"]>[1]) => {
        pendingRoute.current = [section, detail];
        connection.current?.reportRoute(section, detail);
      },
      reportInteraction: (action: string, detail?: string) => connection.current?.reportInteraction(action, detail),
      reportError: (error: unknown) => connection.current?.reportError(error, false),
      pushRecord: (next: Record<string, unknown>, baseRevision: number) => connection.current?.pushRecord(next, baseRevision) ?? false,
    }),
    [],
  );

  const value = useMemo<HostContextValue>(() => ({ embedded, connected, record, portfolioUrl, ...actions }), [connected, record, actions]);

  return <HostContext value={value}>{children}</HostContext>;
}
