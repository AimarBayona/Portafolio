import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useHost } from "../../host/context";
import { Button } from "../../shared/ui/Button";
import { Panel } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import probeSrc from "./LazyProbe.tsx?raw";
import panelSrc from "./ResourcePanel.tsx?raw";

/** Tiempo real de import() del chunk (sólo la primera vez: React.lazy cachea el módulo). */
const chunk = { importMs: null as number | null };

const ResourcePanel = lazy(() => {
  const start = performance.now();
  return import("./ResourcePanel").then((mod) => {
    chunk.importMs = performance.now() - start;
    return mod;
  });
});

type Attempt = { n: number; totalMs: number; importMs: number | null; first: boolean };

export function LazyProbe() {
  const { reportInteraction } = useHost();
  const [shown, setShown] = useState(false);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const t0 = useRef(0);

  const onCommit = useCallback(() => {
    // Sólo el primer commit tras el clic (StrictMode repite los layout effects al montar en desarrollo).
    if (t0.current === 0) return;
    const totalMs = performance.now() - t0.current;
    t0.current = 0;
    // La duración del import() se consume una sola vez: las cargas siguientes usan la caché.
    const importMs = chunk.importMs;
    chunk.importMs = null;
    const first = importMs !== null;
    setAttempts((prev) => [{ n: prev.length + 1, totalMs, importMs, first }, ...prev].slice(0, 8));
  }, []);

  const toggle = () => {
    if (!shown) {
      t0.current = performance.now();
      reportInteraction("lazy-probe-load");
    }
    setShown((s) => !s);
  };

  return (
    <DemoFrame
      id="lazy-probe"
      title="Suspense + React.lazy"
      summary="El panel siguiente es un chunk separado. La primera carga incluye la descarga; las siguientes usan el módulo ya resuelto."
      preview={
        <div className="grid gap-3">
          <div>
            <Button onClick={toggle}>{shown ? "Desmontar panel" : "Montar panel diferido"}</Button>
          </div>
          <div className="min-h-24 rounded-md border border-dashed border-border-strong p-3">
            {shown ? (
              <Suspense fallback={<div role="status" aria-label="Cargando módulo" className="pf-skeleton h-24" />}>
                <ResourcePanel onCommit={onCommit} />
              </Suspense>
            ) : (
              <p className="text-sm text-muted-foreground">Panel desmontado.</p>
            )}
          </div>
        </div>
      }
      inspector={
        <Panel tour="lazy-measure" title="Medido en este navegador">
          {attempts.length === 0 ? (
            <p className="text-xs text-muted-foreground">Monta el panel para medir.</p>
          ) : (
            <ol className="grid gap-1 font-mono text-xs text-foreground">
              {attempts.map((a) => (
                <li key={a.n}>
                  #{a.n} · clic → commit {a.totalMs.toFixed(1)} ms
                  {a.first && a.importMs !== null ? ` · import() ${a.importMs.toFixed(1)} ms` : " · módulo ya resuelto (caché de React.lazy)"}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      }
      sources={[
        { path: "features/performance/LazyProbe.tsx", code: probeSrc },
        { path: "features/performance/ResourcePanel.tsx", code: panelSrc },
      ]}
      decision={{
        problem: "Código que sólo usa parte de los visitantes penaliza la carga inicial de todos.",
        decision: "React.lazy + Suspense por sección y por panel pesado; el fallback reserva espacio para no provocar saltos de layout.",
        tradeoffs: ["La primera apertura paga la latencia de red", "Un chunk que falla queda cacheado por React.lazy: requiere recargar o un import con reintento"],
      }}
    />
  );
}
