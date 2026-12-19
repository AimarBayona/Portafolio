import { useState, type ReactNode } from "react";
import { useHost } from "../../host/context";
import { ErrorBoundary } from "../../shared/errors/ErrorBoundary";
import { useEventLog } from "../../shared/hooks/useEventLog";
import { Button } from "../../shared/ui/Button";
import { Panel } from "../../shared/ui/Controls";
import { DemoFrame, SectionHeader } from "../../shared/ui/DemoFrame";
import { EventLog } from "../../shared/ui/EventLog";
import { ResilientPanel } from "./ResilientPanel";
import { CrashWidget, Heartbeat, RetryWidget, type OnEvent } from "./widgets";
import sectionSrc from "./ResilienceSection.tsx?raw";
import widgetsSrc from "./widgets.tsx?raw";
import retrySrc from "./retry.ts?raw";
import serviceSrc from "./fake-service.ts?raw";
import panelSrc from "./ResilientPanel.tsx?raw";
import inspectorSrc from "./Inspector.tsx?raw";
import boundarySrc from "../../shared/errors/ErrorBoundary.tsx?raw";

/** Cada widget tiene su propio boundary: un fallo queda contenido en su tarjeta. */
function Widget({ title, note, onEvent, onReset, children }: { title: string; note: string; onEvent: OnEvent; onReset?: () => void; children: ReactNode }) {
  const { reportError } = useHost();
  return (
    <article className="grid min-w-0 content-start gap-3 rounded-md border border-border bg-surface p-3 sm:p-4">
      <header>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground">{note}</p>
      </header>
      <ErrorBoundary
        onError={(error) => {
          reportError(error);
          onEvent(`${title} · boundary`, error.message);
        }}
        fallback={({ error, reset }) => (
          <div role="alert" className="grid gap-2 rounded-md bg-danger-surface p-3 text-sm">
            <p className="font-medium text-danger">Widget detenido</p>
            <p className="break-words text-xs text-foreground">{error.message}</p>
            <p className="text-xs text-muted-foreground">Reportado al host (FRAME_ERROR no fatal).</p>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  onReset?.();
                  reset();
                  onEvent(`${title} · recuperado`, "estado del subárbol reiniciado");
                }}
              >
                Recuperar widget
              </Button>
            </div>
          </div>
        )}
      >
        {children}
      </ErrorBoundary>
    </article>
  );
}

export function ResilienceLab() {
  const { reportInteraction } = useHost();
  const log = useEventLog(60);
  const [crash, setCrash] = useState(false);
  const onEvent: OnEvent = (name, detail) => log.push(name, detail);
  const errors = log.entries.filter((e) => e.name.includes("boundary") || e.name.includes("error")).length;

  const preview = (
    <div className="grid gap-3 md:grid-cols-2">
      <Widget title="Datos remotos" note="Servicio simulado · 3 reintentos con backoff exponencial" onEvent={onEvent}>
        <RetryWidget onEvent={onEvent} />
      </Widget>
      <Widget
        title="Contador"
        note="Fallo de render (boundary) frente a fallo en evento (try/catch)"
        onEvent={onEvent}
        onReset={() => setCrash(false)}
      >
        <CrashWidget
          onEvent={onEvent}
          crash={crash}
          onCrash={() => {
            setCrash(true);
            onEvent("contador · fallo de render provocado");
            reportInteraction("resilience-crash", "contador");
          }}
        />
      </Widget>
      <Widget title="Inspector diferido" note="React.lazy + use(promise) + boundary propio" onEvent={onEvent}>
        <ResilientPanel onEvent={onEvent} />
      </Widget>
      <Widget title="Latido" note="Sin fallos: verifica que el resto sigue funcionando" onEvent={onEvent}>
        <Heartbeat />
      </Widget>
    </div>
  );

  return (
    <DemoFrame
      id="resilience-lab"
      title="Fallos aislados"
      summary="Provoca un fallo en un widget y comprueba que los demás siguen respondiendo. La latencia y los errores del servicio son simulados; la captura, el reporte y la recuperación son reales."
      preview={preview}
      inspector={
        <>
          <Panel tour="resilience-summary" title="Resumen">
            <p className="text-xs text-foreground">
              Eventos: <span className="font-mono">{log.entries.length}</span> · errores registrados: <span className="font-mono">{errors}</span>
            </p>
          </Panel>
          <Panel
            title="Registro"
            actions={
              <button type="button" onClick={log.clear} className="text-xs text-muted-foreground underline">
                Limpiar
              </button>
            }
          >
            <EventLog entries={log.entries} label="Eventos de resiliencia" />
          </Panel>
        </>
      }
      sources={[
        { path: "features/resilience/ResilienceSection.tsx", code: sectionSrc },
        { path: "features/resilience/widgets.tsx", code: widgetsSrc },
        { path: "features/resilience/retry.ts", code: retrySrc },
        { path: "features/resilience/fake-service.ts", code: serviceSrc },
        { path: "features/resilience/ResilientPanel.tsx", code: panelSrc },
        { path: "features/resilience/Inspector.tsx", code: inspectorSrc },
        { path: "shared/errors/ErrorBoundary.tsx", code: boundarySrc },
      ]}
      decision={{
        problem: "Un error de render no capturado desmonta todo el árbol de React; un fallo de red transitorio no debería mostrarse como error definitivo.",
        decision: "Un Error Boundary por widget con reporte al host, reintentos con backoff y jitter cancelables con AbortController, y estados de UI como unión discriminada.",
        tradeoffs: [
          "Recuperar un boundary remonta el subárbol y pierde su estado local",
          "Los boundaries no capturan errores de eventos ni asíncronos: requieren try/catch",
          "Reintentar operaciones no idempotentes exige cuidado en el servidor",
        ],
      }}
    />
  );
}

export default function ResilienceSection() {
  return (
    <div className="grid gap-12">
      <SectionHeader eyebrow="Resiliencia" title="Que un fallo no se propague">
        Error Boundaries, Suspense y estados de carga, vacío y error explícitos. Los errores capturados se envían al host como <code>FRAME_ERROR</code> no
        fatal y aparecen en su bus de mensajes.
      </SectionHeader>
      <ResilienceLab />
    </div>
  );
}
