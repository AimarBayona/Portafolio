import { lazy, Suspense, useState } from "react";
import { useHost } from "../../host/context";
import { ErrorBoundary } from "../../shared/errors/ErrorBoundary";
import { Button } from "../../shared/ui/Button";
import { fetchInspectorData, type InspectorData } from "./inspector-data";

const Inspector = lazy(() => import("./Inspector"));

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="status" aria-label="Cargando inspector">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="pf-skeleton h-16" />
      ))}
    </div>
  );
}

export function ResilientPanel({ onEvent }: { onEvent?: (name: string, detail?: string) => void }) {
  const { reportError, reportInteraction } = useHost();
  // La promesa vive en estado: se crea en el evento, no durante el render (requisito de `use`).
  const [data, setData] = useState<Promise<InspectorData> | null>(null);
  const [crash, setCrash] = useState(false);
  const [boundaryKey, setBoundaryKey] = useState(0);

  const load = () => {
    setCrash(false);
    setBoundaryKey((k) => k + 1);
    setData(fetchInspectorData());
    reportInteraction("load-inspector");
    onEvent?.("inspector · carga", "lazy + use(promise)");
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={load}>{data ? "Recargar datos" : "Cargar inspector"}</Button>
        <Button variant="danger" disabled={!data || crash} onClick={() => {
            setCrash(true);
            onEvent?.("inspector · fallo provocado");
          }}>
          Provocar error
        </Button>
      </div>

      <div className="min-h-24 rounded-md border border-dashed border-border-strong p-3" aria-live="polite">
        {data ? (
          <ErrorBoundary
            key={boundaryKey}
            onError={(error) => {
              reportError(error);
              onEvent?.("inspector · boundary", error.message);
            }}
            fallback={({ error, reset }) => (
              <div role="alert" className="grid gap-3 rounded-md bg-danger-surface p-4 text-sm">
                <p className="font-medium text-danger">Error capturado por el Error Boundary</p>
                <p className="text-foreground">{error.message}</p>
                <p className="text-muted-foreground">Se reportó al host como FRAME_ERROR no fatal (visible en el bus de mensajes).</p>
                <div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCrash(false);
                      reset();
                      onEvent?.("inspector · recuperado");
                    }}
                  >
                    Recuperar componente
                  </Button>
                </div>
              </div>
            )}
          >
            <Suspense fallback={<Skeleton />}>
              <Inspector data={data} crash={crash} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <p className="text-sm text-muted-foreground">El módulo del inspector todavía no se ha descargado. Abre la pestaña de red para ver la petición del chunk.</p>
        )}
      </div>
    </div>
  );
}
