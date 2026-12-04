import { use } from "react";
import type { InspectorData } from "./inspector-data";

/**
 * Módulo cargado con React.lazy (chunk independiente en el build). Lee datos con `use()`,
 * por lo que suspende hasta que la promesa se resuelve, y lanza si se le pide fallar.
 */
export default function Inspector({ data, crash }: { data: Promise<InspectorData>; crash: boolean }) {
  const result = use(data);
  if (crash) throw new Error("Fallo simulado en <Inspector>: el boundary lo aísla del resto de la app.");
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-sm sm:grid-cols-4">
      {result.metrics.map((m) => (
        <div key={m.label} className="bg-surface p-3">
          <dt className="text-xs text-muted-foreground">{m.label}</dt>
          <dd className="mt-1 font-mono text-foreground">{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}
