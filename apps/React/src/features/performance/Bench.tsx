import { memo, Profiler, useCallback, useDeferredValue, useId, useLayoutEffect, useMemo, useRef, useState, type ProfilerOnRenderCallback } from "react";
import { useHost } from "../../host/context";
import { Button } from "../../shared/ui/Button";
import { Panel, Segmented, Switch } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { filterRows, ROWS, rowCommits, type Row } from "./dataset";
import { VirtualList } from "./VirtualList";
import benchSrc from "./Bench.tsx?raw";
import virtualSrc from "./VirtualList.tsx?raw";
import rangeSrc from "./virtual-range.ts?raw";
import datasetSrc from "./dataset.ts?raw";

type Size = "100" | "5000" | "10000";
type Strategy = "full" | "virtual";
type Interaction = "filter" | "parent" | "toggle";
type Config = { size: Size; strategy: Strategy; memo: boolean; stableHandler: boolean; memoFilter: boolean; deferred: boolean; interaction: Interaction };
type Sig = { query: string; tick: number; visible: boolean };
type Result = {
  run: number;
  config: Config;
  steps: number;
  commits: number;
  renderMs: number;
  maxCommitMs: number;
  rowCommits: number;
  meanUpdateMs: number;
  maxUpdateMs: number;
  profiler: boolean;
  timedOut: boolean;
};

const ROW_HEIGHT = 32;
const VIEWPORT = 320;
const FILTER_STEPS = ["a", "al", "alp", "alph", "alpha", ""];
const STEP_COUNT = 6;
const INTERACTION_LABEL: Record<Interaction, string> = {
  filter: "Filtrar (6 pulsaciones)",
  parent: "Re-render del padre (×6)",
  toggle: "Montar/desmontar (×6)",
};

// ─────────────────────────────── Filas y lista ───────────────────────────────

type RowProps = { row: Row; selected: boolean; onSelect: (id: number) => void };

function RowView({ row, selected, onSelect }: RowProps) {
  // Instrumentación: cuenta commits de fila fuera del render (layout effect, antes que el del padre).
  useLayoutEffect(() => {
    rowCommits.count += 1;
  });
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(row.id)}
      className={`flex h-8 w-full items-center justify-between gap-3 border-b border-border px-3 text-left font-mono text-xs ${selected ? "bg-primary-soft" : "hover:bg-surface-2"}`}
    >
      <span className="truncate text-foreground">{row.name}</span>
      <span className="shrink-0 text-muted-foreground">
        {row.group} · {row.value}
      </span>
    </button>
  );
}
const MemoRowView = memo(RowView);

type ListProps = { rows: readonly Row[]; strategy: Strategy; memoRows: boolean; selectedId: number | null; onSelect: (id: number) => void };

function Rows({ rows, strategy, memoRows, selectedId, onSelect }: ListProps) {
  const RowComponent = memoRows ? MemoRowView : RowView;
  if (rows.length === 0) return <p className="p-3 text-sm text-muted-foreground">Sin coincidencias.</p>;
  if (strategy === "virtual") {
    return (
      <VirtualList
        label="Lista virtualizada"
        items={rows}
        rowHeight={ROW_HEIGHT}
        height={VIEWPORT}
        getKey={(r) => r.id}
        renderRow={(r) => <RowComponent row={r} selected={r.id === selectedId} onSelect={onSelect} />}
      />
    );
  }
  return (
    <div role="region" aria-label="Lista completa" tabIndex={0} className="overflow-y-auto rounded-md border border-border" style={{ height: VIEWPORT }}>
      <ul className="m-0 list-none p-0">
        {rows.map((r) => (
          <li key={r.id}>
            <RowComponent row={r} selected={r.id === selectedId} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type BodyProps = Omit<ListProps, "rows"> & { base: readonly Row[]; query: string; memoFilter: boolean };

function FilteredMemo({ base, query, ...rest }: Omit<BodyProps, "memoFilter">) {
  const rows = useMemo(() => filterRows(base, query), [base, query]);
  return <Rows rows={rows} {...rest} />;
}

function FilteredPlain({ base, query, ...rest }: Omit<BodyProps, "memoFilter">) {
  const rows = filterRows(base, query); // se recalcula en cada render
  return <Rows rows={rows} {...rest} />;
}

function ListBody({ memoFilter, ...rest }: BodyProps) {
  return memoFilter ? <FilteredMemo {...rest} /> : <FilteredPlain {...rest} />;
}
const MemoListBody = memo(ListBody);

// ─────────────────────────────── Banco de pruebas ───────────────────────────────

const ms = (n: number) => n.toFixed(1);

export function Bench() {
  const { reportInteraction } = useHost();
  const inputId = useId();
  const [cfg, setCfg] = useState<Config>({ size: "5000", strategy: "full", memo: true, stableHandler: true, memoFilter: true, deferred: false, interaction: "filter" });
  const [query, setQuery] = useState("");
  const [tick, setTick] = useState(0);
  const [visible, setVisible] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);

  const deferredQuery = useDeferredValue(query);
  const listQuery = cfg.deferred ? deferredQuery : query;
  const base = useMemo(() => ROWS.slice(0, Number(cfg.size)), [cfg.size]);
  const stableSelect = useCallback((id: number) => setSelectedId(id), []);
  const onSelect = cfg.stableHandler ? stableSelect : (id: number) => setSelectedId(id);
  const Body = cfg.memo ? MemoListBody : ListBody;

  // Medición: <Profiler> acumula sólo mientras `active` es true.
  const rec = useRef({ active: false, commits: 0, sum: 0, max: 0, calls: 0 });
  const onRender = useCallback<ProfilerOnRenderCallback>((_id, _phase, actualDuration) => {
    const r = rec.current;
    r.calls += 1;
    if (!r.active) return;
    r.commits += 1;
    r.sum += actualDuration;
    r.max = Math.max(r.max, actualDuration);
  }, []);

  // Detección de "actualizado": tras cada commit se publica la firma renderizada. Con
  // useDeferredValue, la firma sólo coincide cuando se confirma el render diferido.
  const sig = useRef<Sig>({ query: "", tick: 0, visible: true });
  const waiter = useRef<{ match: (s: Sig) => boolean; resolve: (ok: boolean) => void } | null>(null);
  useLayoutEffect(() => {
    const s = { query: listQuery, tick, visible };
    sig.current = s;
    const w = waiter.current;
    if (w && w.match(s)) {
      waiter.current = null;
      w.resolve(true);
    }
  });

  const waitFor = (match: (s: Sig) => boolean) =>
    new Promise<boolean>((resolve) => {
      if (match(sig.current)) return resolve(true);
      waiter.current = { match, resolve };
      setTimeout(() => {
        if (waiter.current?.resolve === resolve) {
          waiter.current = null;
          resolve(false);
        }
      }, 8000);
    });
  const idle = () => new Promise((r) => setTimeout(r, 40));

  const run = async () => {
    setRunning(true);
    const config = cfg;
    // Estado base idéntico para todas las configuraciones.
    setQuery("");
    setVisible(true);
    await waitFor((s) => s.query === "" && s.visible);
    await idle();

    Object.assign(rec.current, { active: true, commits: 0, sum: 0, max: 0, calls: 0 });
    rowCommits.count = 0;
    const times: number[] = [];
    let timedOut = false;

    for (let i = 0; i < STEP_COUNT; i++) {
      const t0 = performance.now();
      let ok: boolean;
      if (config.interaction === "filter") {
        const q = FILTER_STEPS[i] ?? "";
        setQuery(q);
        ok = await waitFor((s) => s.query === q);
      } else if (config.interaction === "parent") {
        const target = sig.current.tick + 1;
        setTick(target);
        ok = await waitFor((s) => s.tick === target);
      } else {
        const target = i % 2 === 1;
        setVisible(target);
        ok = await waitFor((s) => s.visible === target);
      }
      times.push(performance.now() - t0);
      timedOut ||= !ok;
      await idle();
    }

    const r = rec.current;
    r.active = false;
    const result: Result = {
      run: 0,
      config,
      steps: STEP_COUNT,
      commits: r.commits,
      renderMs: r.sum,
      maxCommitMs: r.max,
      rowCommits: rowCommits.count,
      meanUpdateMs: times.reduce((a, b) => a + b, 0) / times.length,
      maxUpdateMs: Math.max(...times),
      profiler: r.calls > 0,
      timedOut,
    };
    setResults((prev) => [{ ...result, run: (prev[0]?.run ?? 0) + 1 }, ...prev].slice(0, 20));
    setRunning(false);
    reportInteraction("perf-bench-run", `${config.interaction} · ${config.size} · ${config.strategy} · ${ms(result.meanUpdateMs)} ms`);
  };

  const set = <K extends keyof Config>(key: K) => (value: Config[K]) => setCfg((c) => ({ ...c, [key]: value }));

  const preview = (
    <div className="grid gap-5">
      {/* Deshabilitado durante la medición: la configuración no puede cambiar a mitad de ejecución. */}
      <fieldset disabled={running} className="grid min-w-0 gap-3 disabled:opacity-60 sm:grid-cols-2">
        <legend className="pf-sr-only">Configuración del escenario</legend>
        <Segmented<Size>
          label="Filas"
          value={cfg.size}
          onChange={set("size")}
          options={[
            { value: "100", label: "100" },
            { value: "5000", label: "5 000" },
            { value: "10000", label: "10 000" },
          ]}
        />
        <Segmented<Strategy>
          label="Render de la lista"
          value={cfg.strategy}
          onChange={set("strategy")}
          options={[
            { value: "full", label: "Completo" },
            { value: "virtual", label: "Virtualizado" },
          ]}
        />
        <Segmented<Interaction>
          label="Interacción medida"
          value={cfg.interaction}
          onChange={set("interaction")}
          options={(Object.keys(INTERACTION_LABEL) as Interaction[]).map((k) => ({ value: k, label: INTERACTION_LABEL[k] }))}
        />
        <div className="grid gap-1">
          <Switch label="React.memo (lista y filas)" checked={cfg.memo} onChange={set("memo")} />
          <Switch label="useCallback (onSelect)" checked={cfg.stableHandler} onChange={set("stableHandler")} />
          <Switch label="useMemo (filtrado)" checked={cfg.memoFilter} onChange={set("memoFilter")} />
          <Switch label="useDeferredValue (consulta)" checked={cfg.deferred} onChange={set("deferred")} />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} disabled={running}>
          {running ? "Midiendo…" : "Ejecutar medición"}
        </Button>
        <Button variant="outline" onClick={() => setResults([])} disabled={running || results.length === 0}>
          Limpiar resultados
        </Button>
        <span role="status" className="text-xs text-muted-foreground">
          {running ? `Ejecutando: ${INTERACTION_LABEL[cfg.interaction]}` : ""}
        </span>
      </div>

      <Profiler id="bench" onRender={onRender}>
        <div className="grid gap-2">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div>
              <label htmlFor={inputId} className="text-sm font-medium text-foreground">
                Filtro <span className="text-muted-foreground">(también se puede escribir a mano)</span>
              </label>
              <input
                id={inputId}
                value={query}
                disabled={running}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="alpha, sigma, 00042…"
                className="mt-1 min-h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-foreground placeholder:text-subtle-foreground"
              />
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              tick padre: {tick} · seleccionada: {selectedId ?? "—"}
            </p>
          </div>
          <div className={query !== listQuery ? "opacity-60" : ""} aria-busy={query !== listQuery}>
            {visible ? (
              <Body base={base} query={listQuery} memoFilter={cfg.memoFilter} memoRows={cfg.memo} strategy={cfg.strategy} selectedId={selectedId} onSelect={onSelect} />
            ) : (
              <p className="grid place-items-center rounded-md border border-dashed border-border-strong text-sm text-muted-foreground" style={{ height: VIEWPORT }}>
                Lista desmontada (render condicional)
              </p>
            )}
          </div>
        </div>
      </Profiler>
    </div>
  );

  const inspector = (
    <>
      <Panel title="Resultados · medido en este navegador" tour="bench-results">
        {results.length === 0 ? (
          <p className="text-xs text-muted-foreground">Ejecuta la misma interacción con distintas configuraciones y compara aquí.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-xs">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-1 pr-2 font-medium">#</th>
                  <th scope="col" className="py-1 pr-2 font-medium">Configuración</th>
                  <th scope="col" className="py-1 pr-2 text-right font-medium">Commits</th>
                  <th scope="col" className="py-1 pr-2 text-right font-medium">Render Σ ms</th>
                  <th scope="col" className="py-1 pr-2 text-right font-medium">Commit máx. ms</th>
                  <th scope="col" className="py-1 pr-2 text-right font-medium">Filas renderizadas</th>
                  <th scope="col" className="py-1 text-right font-medium">Actualización media / máx. ms</th>
                </tr>
              </thead>
              <tbody className="font-mono text-foreground">
                {results.map((r) => (
                  <tr key={r.run} className="border-b border-border align-top">
                    <td className="py-1 pr-2">{r.run}</td>
                    <td className="py-1 pr-2 font-sans">
                      {INTERACTION_LABEL[r.config.interaction]} · {Number(r.config.size).toLocaleString("es-CO")} · {r.config.strategy === "full" ? "completo" : "virtual"}
                      <span className="block text-muted-foreground">
                        memo {r.config.memo ? "✓" : "✗"} · useCallback {r.config.stableHandler ? "✓" : "✗"} · useMemo {r.config.memoFilter ? "✓" : "✗"} · deferred{" "}
                        {r.config.deferred ? "✓" : "✗"}
                        {r.timedOut ? " · ⚠ tiempo agotado" : ""}
                      </span>
                    </td>
                    <td className="py-1 pr-2 text-right">{r.profiler ? r.commits : "n/d"}</td>
                    <td className="py-1 pr-2 text-right">{r.profiler ? ms(r.renderMs) : "n/d"}</td>
                    <td className="py-1 pr-2 text-right">{r.profiler ? ms(r.maxCommitMs) : "n/d"}</td>
                    <td className="py-1 pr-2 text-right">{r.rowCommits.toLocaleString("es-CO")}</td>
                    <td className="py-1 text-right">
                      {ms(r.meanUpdateMs)} / {ms(r.maxUpdateMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Qué mide cada columna">
        <dl className="grid gap-1.5 text-xs">
          <div>
            <dt className="inline font-medium text-foreground">Commits · Render Σ · Commit máx.: </dt>
            <dd className="inline text-muted-foreground">
              &lt;Profiler&gt; onRender: número de commits del subárbol y suma/máximo de actualDuration (tiempo de render de React, sin layout ni pintura).
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-foreground">Filas renderizadas: </dt>
            <dd className="inline text-muted-foreground">commits de componentes fila (layout effect por fila). memo las reduce; la virtualización acota el máximo.</dd>
          </div>
          <div>
            <dt className="inline font-medium text-foreground">Actualización: </dt>
            <dd className="inline text-muted-foreground">
              performance.now() desde el setState hasta el commit que muestra el valor final (incluye el render diferido si está activo).
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Build: {import.meta.env.DEV ? "desarrollo (más lento, StrictMode y comprobaciones extra)" : "producción con perfilado de React habilitado"}. Los valores
          varían entre ejecuciones y dispositivos: compara configuraciones en la misma sesión.
        </p>
      </Panel>
    </>
  );

  return (
    <DemoFrame
      id="perf-bench"
      title="Banco de pruebas de render"
      summary="Elige filas, estrategia y optimizaciones; ejecuta la misma interacción programada y compara las ejecuciones en la tabla. Nada está precalculado."
      preview={preview}
      inspector={inspector}
      sources={[
        { path: "features/performance/Bench.tsx", code: benchSrc },
        { path: "features/performance/VirtualList.tsx", code: virtualSrc },
        { path: "features/performance/virtual-range.ts", code: rangeSrc },
        { path: "features/performance/dataset.ts", code: datasetSrc },
      ]}
      decision={{
        problem: "Optimizar sin medir lleva a memoizar todo (coste de comparación y de lectura) o a no detectar el cuello de botella real.",
        decision: "Medir cada configuración con <Profiler> y performance.now() sobre la misma interacción; virtualizar cuando el número de nodos domina.",
        tradeoffs: [
          "memo sin useCallback no evita renders: la prop función cambia en cada render",
          "La virtualización requiere altura fija o medición, y rompe la búsqueda nativa del navegador (Ctrl+F)",
          "El perfilado en producción añade una pequeña sobrecarga al build",
        ],
      }}
    />
  );
}
