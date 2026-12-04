import { useState } from "react";
import { Tabs } from "../components/tabs/Tabs";
import { Button } from "../components/ui/Button";
import { useHost } from "../host/context";

type Env = "dev" | "qa" | "prod";
const ENVS: { id: Env; label: string; detail: string }[] = [
  { id: "dev", label: "Desarrollo", detail: "Integración continua de ramas de funcionalidad." },
  { id: "qa", label: "QA", detail: "Validación funcional antes del release." },
  { id: "prod", label: "Producción", detail: "Release coordinado con Backend, QA y DevOps." },
];

export function CompoundTabsDemo() {
  const { reportInteraction } = useHost();
  const [env, setEnv] = useState<Env>("dev");

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Modo controlado</p>
        <p className="mb-3 text-xs text-muted-foreground">El estado vive en el padre; controles externos y pestañas lo comparten.</p>
        <Tabs.Root<Env>
          value={env}
          defaultValue="dev"
          onValueChange={(v) => {
            setEnv(v);
            reportInteraction("tabs-controlled", v);
          }}
        >
          <Tabs.List label="Entornos (controlado)">
            {ENVS.map((e) => (
              <Tabs.Trigger key={e.id} value={e.id}>{e.label}</Tabs.Trigger>
            ))}
          </Tabs.List>
          {ENVS.map((e) => (
            <Tabs.Panel key={e.id} value={e.id}>
              <p className="mt-3 rounded-md bg-surface-2 p-3 text-sm text-foreground">{e.detail}</p>
            </Tabs.Panel>
          ))}
        </Tabs.Root>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">estado padre: {env}</span>
          <Button variant="outline" onClick={() => setEnv("prod")}>Ir a producción</Button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Modo no controlado</p>
        <p className="mb-3 text-xs text-muted-foreground">Mismo componente, sin estado externo: sólo defaultValue.</p>
        <Tabs.Root defaultValue="qa">
          <Tabs.List label="Entornos (no controlado)">
            {ENVS.map((e) => (
              <Tabs.Trigger key={e.id} value={e.id}>{e.label}</Tabs.Trigger>
            ))}
          </Tabs.List>
          {ENVS.map((e) => (
            <Tabs.Panel key={e.id} value={e.id}>
              <p className="mt-3 rounded-md bg-surface-2 p-3 text-sm text-foreground">{e.detail}</p>
            </Tabs.Panel>
          ))}
        </Tabs.Root>
        <p className="mt-3 text-xs text-muted-foreground">Teclado: ← → Inicio Fin. Roles y relaciones ARIA del patrón Tabs.</p>
      </div>
    </div>
  );
}

export const compoundTabsCode = `function Root<T extends string>({ value, defaultValue, onValueChange, children }: RootProps<T>) {
  const [current, setCurrent] = useControllableState<T>({ value, defaultValue, onChange: onValueChange });
  return <TabsContext value={{ value: current, select: setCurrent, baseId: useId() }}>{children}</TabsContext>;
}

export const Tabs = { Root, List, Trigger, Panel };

<Tabs.Root<Env> value={env} onValueChange={setEnv}>   // controlado y tipado
  <Tabs.List label="Entornos"><Tabs.Trigger value="dev">Dev</Tabs.Trigger></Tabs.List>
  <Tabs.Panel value="dev">…</Tabs.Panel>
</Tabs.Root>`;
