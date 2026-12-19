import { useState } from "react";
import { useHost } from "../../host/context";
import { ErrorBoundary } from "../../shared/errors/ErrorBoundary";
import { useEventLog } from "../../shared/hooks/useEventLog";
import { Button } from "../../shared/ui/Button";
import { Panel } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { EventLog } from "../../shared/ui/EventLog";
import { Tabs } from "../../shared/ui/Tabs";
import { Popover } from "./popover/Popover";
import boundarySrc from "../../shared/errors/ErrorBoundary.tsx?raw";
import edgeSrc from "./EdgeCases.tsx?raw";

type Misuse = "none" | "tabs" | "popover";

/** Uso incorrecto intencionado: subcomponentes sin su Root. */
function Misused({ kind }: { kind: Misuse }) {
  if (kind === "tabs") return <Tabs.Trigger value="huérfano">Huérfano</Tabs.Trigger>;
  if (kind === "popover") return <Popover.Close>Cerrar</Popover.Close>;
  return <p className="text-sm text-muted-foreground">Sin errores. Elige un uso incorrecto para renderizarlo.</p>;
}

const KEYS: [string, string][] = [
  ["← → / ↑ ↓", "Pestaña anterior/siguiente según aria-orientation (circular)"],
  ["Inicio / Fin", "Primera / última pestaña habilitada"],
  ["Enter / Espacio", "Activa la pestaña enfocada (modo manual)"],
  ["Tab", "Entra en la pestaña seleccionada y salta al panel"],
  ["Escape", "Cierra el popover y devuelve el foco al trigger"],
];

export function EdgeCases() {
  const { reportError } = useHost();
  const log = useEventLog();
  const [kind, setKind] = useState<Misuse>("none");

  const preview = (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" onClick={() => setKind("tabs")}>
          &lt;Tabs.Trigger&gt; sin Root
        </Button>
        <Button variant="danger" onClick={() => setKind("popover")}>
          &lt;Popover.Close&gt; sin Root
        </Button>
      </div>
      <div className="rounded-md border border-dashed border-border-strong p-3">
        <ErrorBoundary
          key={kind}
          onError={(error) => {
            log.push("Error Boundary", error.message);
            reportError(error);
          }}
          fallback={({ error }) => (
            <div role="alert" className="grid gap-2 rounded-md bg-danger-surface p-3 text-sm">
              <p className="font-medium text-danger">Error de uso detectado en render</p>
              <p className="break-words font-mono text-xs text-foreground">{error.message}</p>
              <div>
                <Button variant="outline" onClick={() => setKind("none")}>
                  Restablecer
                </Button>
              </div>
            </div>
          )}
        >
          <Misused kind={kind} />
        </ErrorBoundary>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[22rem] text-left text-sm">
          <caption className="pf-eyebrow mb-2 text-left">Teclado soportado</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-1 pr-3 font-medium">Tecla</th>
              <th scope="col" className="py-1 font-medium">Efecto</th>
            </tr>
          </thead>
          <tbody>
            {KEYS.map(([k, d]) => (
              <tr key={k} className="border-b border-border">
                <td className="py-1.5 pr-3 font-mono text-xs text-foreground">{k}</td>
                <td className="py-1.5 text-foreground">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <DemoFrame
      id="edge-cases"
      title="Casos límite"
      summary="Un subcomponente fuera de su Root falla en render con un mensaje que indica cómo corregirlo, en lugar de comportarse de forma silenciosa. El estado vacío (0 pestañas) está en el playground de Tabs."
      preview={preview}
      inspector={
        <Panel tour="edge-errors" title="Errores capturados">
          <EventLog entries={log.entries} label="Errores capturados" empty="Ningún error capturado." />
          <p className="mt-2 text-xs text-muted-foreground">Cada error se envía al host como FRAME_ERROR no fatal.</p>
        </Panel>
      }
      sources={[
        { path: "features/components/EdgeCases.tsx", code: edgeSrc },
        { path: "shared/errors/ErrorBoundary.tsx", code: boundarySrc },
      ]}
      decision={{
        problem: "Un Context con valor por defecto oculta errores de composición: el subcomponente renderiza pero no funciona.",
        decision: "Context con null por defecto y un hook de acceso que lanza un error con el nombre del subcomponente.",
        tradeoffs: ["El error aparece en runtime, no en compilación", "Requiere un Error Boundary para no tumbar la vista"],
      }}
    />
  );
}
