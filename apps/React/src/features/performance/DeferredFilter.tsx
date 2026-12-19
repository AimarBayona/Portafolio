import { memo, Profiler, useCallback, useDeferredValue, useId, useMemo, useState, type ProfilerOnRenderCallback } from "react";
import { useHost } from "../../host/context";
import { useRenderCount } from "../../shared/hooks/useRenderCount";
import { Panel, RenderBadge, Switch } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import deferredSrc from "./DeferredFilter.tsx?raw";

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

/**
 * El Profiler vive dentro del componente memoizado: si el padre se re-renderiza (p. ej. al
 * registrar un commit) y la lista se salta el render, el Profiler no se toca y no hay
 * onRender. Con el Profiler fuera, cada registro provocaba otro commit: bucle infinito.
 */
const ResultList = memo(function ResultList({ query, onRender }: { query: string; onRender: ProfilerOnRenderCallback }) {
  const renders = useRenderCount<HTMLSpanElement>();
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ITEMS.filter((i) => i.name.toLowerCase().includes(q)) : ITEMS;
  }, [query]);
  const visible = matches.slice(0, 600);
  return (
    <Profiler id="deferred-list" onRender={onRender}>
      <p className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {matches.length} coincidencias · se muestran {visible.length}
        </span>
        <RenderBadge counterRef={renders} label="commits de la lista" />
      </p>
      <ul tabIndex={0} aria-label="Resultados del filtro" className="mt-2 max-h-64 overflow-y-auto rounded-md border border-border focus-visible:outline-2">
        {visible.map((i) => (
          <Row key={i.id} name={i.name} layer={i.layer} />
        ))}
      </ul>
    </Profiler>
  );
});

type Commit = { id: number; phase: string; ms: number };

export function DeferredFilter() {
  const { reportInteraction } = useHost();
  const [query, setQuery] = useState("");
  const [deferredMode, setDeferredMode] = useState(true);
  const [commits, setCommits] = useState<Commit[]>([]);
  const deferred = useDeferredValue(query);
  const listQuery = deferredMode ? deferred : query;
  const stale = deferredMode && query !== deferred;
  const inputId = useId();

  // Estable (useCallback): si cambiara en cada render, el memo de la lista no serviría.
  const onRender = useCallback<ProfilerOnRenderCallback>((_id, phase, actualDuration) => {
    setCommits((prev) => [{ id: (prev[0]?.id ?? 0) + 1, phase, ms: actualDuration }, ...prev].slice(0, 8));
  }, []);

  const preview = (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <label htmlFor={inputId} className="text-sm font-medium text-foreground">
            Filtrar catálogo <span className="text-muted-foreground">(3 000 elementos sintéticos, ~0,1 ms de coste artificial por fila)</span>
          </label>
          <input
            id={inputId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe rápido: form, grid, v3…"
            className="mt-1.5 min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-foreground placeholder:text-subtle-foreground"
          />
        </div>
        <Switch
          label="useDeferredValue"
          checked={deferredMode}
          onChange={(checked) => {
            setDeferredMode(checked);
            reportInteraction("toggle-deferred", checked ? "useDeferredValue activado" : "render síncrono");
          }}
        />
      </div>
      <div className={`transition-opacity duration-200 ${stale ? "opacity-60" : "opacity-100"}`} aria-busy={stale}>
        <ResultList query={listQuery} onRender={onRender} />
      </div>
    </div>
  );

  return (
    <DemoFrame
      id="deferred-filter"
      title="Input urgente, lista diferida"
      summary="Con useDeferredValue el input responde en cada tecla y la lista se recalcula en un render de baja prioridad e interrumpible. Desactívalo y escribe rápido para notar el bloqueo."
      preview={preview}
      inspector={
        <>
          <Panel title="Estado actual">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-xs">
              <dt className="font-sans text-muted-foreground">query</dt>
              <dd className="break-all text-foreground">“{query}”</dd>
              <dt className="font-sans text-muted-foreground">deferred</dt>
              <dd className="break-all text-foreground">“{deferred}”</dd>
              <dt className="font-sans text-muted-foreground">obsoleta</dt>
              <dd className="text-foreground">{String(stale)}</dd>
            </dl>
          </Panel>
          <Panel title="Commits de la lista · medido (Profiler)" tour="profiler-commits">
            {commits.length === 0 ? (
              <p className="text-xs text-muted-foreground">Escribe en el filtro.</p>
            ) : (
              <ol className="grid gap-1 font-mono text-xs text-foreground">
                {commits.map((c) => (
                  <li key={c.id}>
                    #{c.id} · {c.phase} · {c.ms.toFixed(1)} ms
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </>
      }
      sources={[{ path: "features/performance/DeferredFilter.tsx", code: deferredSrc }]}
      decision={{
        problem: "Filtrar listas grandes en cada pulsación bloquea el hilo principal y degrada INP.",
        decision: "useDeferredValue separa la urgencia del input del render de la lista; memo + useMemo evitan trabajo repetido.",
        tradeoffs: ["No reduce el trabajo total, sólo lo prioriza", "Requiere que el hijo esté memoizado para saltarse el render urgente", "Para decenas de miles de filas conviene virtualizar"],
      }}
    />
  );
}
