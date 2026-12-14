import type { LogEntry } from "../hooks/useEventLog";

/** Lista de eventos (más reciente primero). role="log" anuncia altas sin interrumpir. */
export function EventLog({ entries, label, empty = "Sin eventos todavía." }: { entries: LogEntry[]; label: string; empty?: string }) {
  if (entries.length === 0) return <p className="text-xs text-muted-foreground">{empty}</p>;
  return (
    <ol role="log" aria-label={label} className="grid max-h-56 gap-1 overflow-y-auto font-mono text-[0.6875rem] leading-snug">
      {entries.map((e) => (
        <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 border-b border-border pb-1">
          <span className="text-muted-foreground">{e.at}</span>
          <span className="min-w-0 break-words text-foreground">
            {e.name}
            {e.detail ? <span className="text-muted-foreground"> · {e.detail}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}
