import { useCallback, useState } from "react";

export type LogEntry = { id: number; at: string; name: string; detail?: string };

let seq = 0;

/** Hora local con milisegundos (HH:MM:SS.mmm). */
export function clock(date = new Date()) {
  return `${date.toLocaleTimeString("es-CO", { hour12: false })}.${String(date.getMilliseconds()).padStart(3, "0")}`;
}

/**
 * Registro acotado de eventos para los inspectores. `push` está pensado para manejadores
 * de eventos o callbacks (nunca durante el render). Mantiene las últimas `max` entradas.
 */
export function useEventLog(max = 40) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const push = useCallback(
    (name: string, detail?: string) => {
      seq += 1;
      const entry: LogEntry = { id: seq, at: clock(), name, detail };
      setEntries((prev) => [entry, ...prev].slice(0, max));
    },
    [max],
  );
  const clear = useCallback(() => setEntries([]), []);
  return { entries, push, clear };
}
