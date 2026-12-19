import { useState } from "react";
import { useHost } from "../../host/context";
import { useEventLog } from "../../shared/hooks/useEventLog";
import { Button } from "../../shared/ui/Button";
import { Panel } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { EventLog } from "../../shared/ui/EventLog";
import { Tabs } from "../../shared/ui/Tabs";
import demoSrc from "./CompoundTabsDemo.tsx?raw";

type Env = "dev" | "qa" | "prod";
const ENVS: { id: Env; label: string; detail: string }[] = [
  { id: "dev", label: "Desarrollo", detail: "Integración continua de ramas de funcionalidad." },
  { id: "qa", label: "QA", detail: "Validación funcional antes del release." },
  { id: "prod", label: "Producción", detail: "Release coordinado con Backend, QA y DevOps." },
];

/** El mismo componente en ambos modos, lado a lado. */
export function CompoundTabsDemo() {
  const { reportInteraction } = useHost();
  const log = useEventLog();
  const [env, setEnv] = useState<Env>("dev");

  const preview = (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="min-w-0">
        <p className="mb-1 text-sm font-medium text-foreground">Controlado</p>
        <p className="mb-3 text-xs text-muted-foreground">El estado vive en el padre; el botón externo y las pestañas lo comparten.</p>
        <Tabs.Root<Env>
          value={env}
          defaultValue="dev"
          onValueChange={(v, { reason }) => {
            setEnv(v);
            log.push("controlado · onValueChange", `${v} (${reason})`);
            reportInteraction("tabs-controlled", v);
          }}
        >
          <Tabs.List label="Entornos (controlado)">
            {ENVS.map((e) => (
              <Tabs.Trigger key={e.id} value={e.id}>
                {e.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {ENVS.map((e) => (
            <Tabs.Panel key={e.id} value={e.id}>
              <p className="mt-3 rounded-md bg-surface-2 p-3 text-sm text-foreground">{e.detail}</p>
            </Tabs.Panel>
          ))}
        </Tabs.Root>
        <div className="mt-3">
          <Button
            variant="outline"
            onClick={() => {
              setEnv("prod");
              log.push("controlado · setState externo", "prod");
            }}
          >
            Ir a producción
          </Button>
        </div>
      </div>
      <div className="min-w-0">
        <p className="mb-1 text-sm font-medium text-foreground">No controlado</p>
        <p className="mb-3 text-xs text-muted-foreground">Mismo componente, sólo defaultValue: el padre no puede cambiarlo.</p>
        <Tabs.Root<Env> defaultValue="qa" onValueChange={(v, { reason }) => log.push("no controlado · onValueChange", `${v} (${reason})`)}>
          <Tabs.List label="Entornos (no controlado)">
            {ENVS.map((e) => (
              <Tabs.Trigger key={e.id} value={e.id}>
                {e.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {ENVS.map((e) => (
            <Tabs.Panel key={e.id} value={e.id}>
              <p className="mt-3 rounded-md bg-surface-2 p-3 text-sm text-foreground">{e.detail}</p>
            </Tabs.Panel>
          ))}
        </Tabs.Root>
      </div>
    </div>
  );

  return (
    <DemoFrame
      id="tabs-modes"
      title="Controlado y no controlado, lado a lado"
      summary="Uso típico de la misma API. Sólo la instancia controlada puede cambiarse desde fuera."
      preview={preview}
      inspector={
        <>
          <Panel title="Estado actual">
            <p className="font-mono text-xs text-foreground">padre.env = “{env}”</p>
          </Panel>
          <Panel tour="tabs-events" title="Eventos">
            <EventLog entries={log.entries} label="Eventos de ambas instancias" />
          </Panel>
        </>
      }
      sources={[{ path: "features/components/CompoundTabsDemo.tsx", code: demoSrc }]}
      decision={{
        problem: "Algunos consumidores necesitan sincronizar la pestaña con la URL o con otro estado; otros no quieren gestionarla.",
        decision: "Misma API para ambos casos, como los inputs nativos: value + onValueChange o defaultValue.",
        tradeoffs: ["Cambiar de modo en caliente no está soportado (aviso en desarrollo)", "El valor interno no es observable salvo por onValueChange"],
      }}
    />
  );
}
