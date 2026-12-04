import { memo, useDeferredValue, useId, useMemo, useState } from "react";
import { useHost } from "../host/context";
import { useRenderCount } from "../hooks/useRenderCount";

/** Dataset sintético y determinista (no son datos reales). */
const PREFIX = ["Form", "Data", "Nav", "Layout", "Input", "Table", "Modal", "Chart", "Auth", "Upload"];
const KIND = ["Field", "Grid", "Panel", "Header", "Select", "Row", "Dialog", "Legend", "Guard", "Dropzone"];
const ITEMS = Array.from({ length: 3000 }, (_, i) => ({
  id: i,
  name: `${PREFIX[i % PREFIX.length]}${KIND[(i * 7) % KIND.length]} v${(i % 9) + 1}.${i % 13}`,
  layer: ["átomo", "molécula", "organismo"][i % 3]!,
}));

/** Coste artificial por fila (~0,1 ms) para hacer perceptible el bloqueo del input. */
function burn() {
  const end = performance.now() + 0.1;
  while (performance.now() < end) {
    /* trabajo sintético */
  }
}

const Row = ({ name, layer }: { name: string; layer: string }) => {
  burn();
  return (
    <li className="flex items-center justify-between gap-3 border-t border-border px-3 py-1.5 font-mono text-xs">
      <span className="truncate text-foreground">{name}</span>
      <span className="shrink-0 text-muted-foreground">{layer}</span>
    </li>
  );
};

const ResultList = memo(function ResultList({ query }: { query: string }) {
  const renders = useRenderCount<HTMLSpanElement>();
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ITEMS.filter((i) => i.name.toLowerCase().includes(q)) : ITEMS;
  }, [query]);
  const visible = matches.slice(0, 600);
  return (
    <div>
      <p className="flex justify-between text-xs text-muted-foreground">
        <span>{matches.length} coincidencias · se muestran {visible.length}</span>
        <span>
          renders de la lista: <span ref={renders} className="font-mono text-foreground">0</span>
        </span>
      </p>
      <ul className="mt-2 max-h-64 overflow-y-auto rounded-md border border-border">
        {visible.map((i) => (
          <Row key={i.id} name={i.name} layer={i.layer} />
        ))}
      </ul>
    </div>
  );
});

export function DeferredFilter() {
  const { reportInteraction } = useHost();
  const [query, setQuery] = useState("");
  const [deferredMode, setDeferredMode] = useState(true);
  const deferred = useDeferredValue(query);
  const listQuery = deferredMode ? deferred : query;
  const stale = deferredMode && query !== deferred;
  const inputId = useId();

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label htmlFor={inputId} className="text-sm font-medium text-foreground">
            Filtrar catálogo de componentes <span className="text-muted-foreground">(3.000 elementos sintéticos)</span>
          </label>
          <input
            id={inputId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe rápido: form, grid, v3…"
            className="mt-1.5 min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-foreground placeholder:text-subtle-foreground"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={deferredMode}
            onChange={(e) => {
              setDeferredMode(e.target.checked);
              reportInteraction("toggle-deferred", e.target.checked ? "useDeferredValue activado" : "render síncrono");
            }}
            className="size-4 accent-[var(--color-brand-ink)]"
          />
          useDeferredValue
        </label>
      </div>
      <div className={`transition-opacity duration-200 ${stale ? "opacity-60" : "opacity-100"}`} aria-busy={stale}>
        <ResultList query={listQuery} />
      </div>
      <p className="text-xs text-muted-foreground">
        Con el modo diferido, el input se actualiza en cada tecla y la lista se recalcula en un render de baja prioridad e interrumpible. Desactívalo para
        comparar: cada tecla bloquea el hilo principal mientras se renderizan las filas.
      </p>
    </div>
  );
}

export const deferredFilterCode = `const deferred = useDeferredValue(query);
const stale = query !== deferred;

// La lista está memoizada: sólo re-renderiza cuando cambia el valor diferido.
const ResultList = memo(function ResultList({ query }: { query: string }) {
  const matches = useMemo(() => filter(ITEMS, query), [query]);
  return <ul>{matches.map((i) => <Row key={i.id} {...i} />)}</ul>;
});

<input value={query} onChange={(e) => setQuery(e.target.value)} />
<div style={{ opacity: stale ? 0.6 : 1 }}>
  <ResultList query={deferred} />
</div>`;
