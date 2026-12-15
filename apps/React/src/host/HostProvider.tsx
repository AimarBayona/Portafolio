import { connectToHost, type HostConnection, type RecordState } from "@portfolio/contracts";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HostContext, isSection, SECTIONS, type HostContextValue, type SectionId } from "./context";

const embedded = typeof window !== "undefined" && window.parent !== window;

/**
 * Integra la app con el host. La conexión es un sistema externo: vive en un ref y sólo
 * su estado observable (connected) pasa a React mediante callback. En StrictMode se
 * crea, se destruye y se vuelve a crear, lo que valida que `disconnect()` no deja fugas.
 */
export function HostProvider({ children }: { children: ReactNode }) {
  const [section, setSection] = useState<SectionId>("overview");
  const [connected, setConnected] = useState(false);
  const [record, setRecord] = useState<RecordState | null>(null);
  const connection = useRef<HostConnection | null>(null);

  useEffect(() => {
    const conn = connectToHost({
      frameId: "react",
      sections: SECTIONS.map((s) => ({ ...s })),
      hostOrigin: import.meta.env.VITE_PORTFOLIO_HOST_ORIGIN,
      onNavigate: (target) => {
        if (isSection(target)) setSection(target);
      },
      onConnectionChange: setConnected,
      onRecord: setRecord,
    });
    connection.current = conn;
    return () => {
      conn.disconnect();
      connection.current = null;
    };
  }, []);

  // Tras el handshake, la conexión reenvía la última ruta conocida.
  useEffect(() => {
    connection.current?.reportRoute(section);
  }, [section]);

  const value = useMemo<HostContextValue>(
    () => ({
      embedded,
      connected,
      section,
      setSection,
      reportInteraction: (action, detail) => connection.current?.reportInteraction(action, detail),
      reportError: (error) => connection.current?.reportError(error, false),
      record,
      pushRecord: (next, baseRevision) => connection.current?.pushRecord(next, baseRevision) ?? false,
    }),
    [connected, section, record],
  );

  return <HostContext value={value}>{children}</HostContext>;
}
