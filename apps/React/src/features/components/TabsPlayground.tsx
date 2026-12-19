import { useRef, useState } from "react";
import { useHost } from "../../host/context";
import { useEventLog } from "../../shared/hooks/useEventLog";
import { Button } from "../../shared/ui/Button";
import { JsonView, Panel, Segmented, Switch } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { EventLog } from "../../shared/ui/EventLog";
import { Tabs, type ChangeReason, type TabsActivation, type TabsOrientation, type TabsSize, type TabsVariant } from "../../shared/ui/Tabs";
import tabsSrc from "../../shared/ui/Tabs.tsx?raw";
import controllableSrc from "../../shared/hooks/useControllableState.ts?raw";
import playgroundSrc from "./TabsPlayground.tsx?raw";

/** Unión literal: Tabs.Root<Topic> tipa `value`, `defaultValue` y `onValueChange`. */
type Topic = "api" | "estado" | "teclado" | "a11y" | "limites";
type Mode = "uncontrolled" | "controlled";
type Count = "0" | "1" | "3" | "5";

const TOPICS: { value: Topic; label: string; body: string }[] = [
  { value: "api", label: "API", body: "Root, List, Trigger y Panel comparten un Context privado; el consumidor decide la estructura." },
  { value: "estado", label: "Estado", body: "useControllableState decide quién es dueño del valor: el padre (value) o el propio Root (defaultValue)." },
  { value: "teclado", label: "Teclado", body: "Flechas según orientación, Inicio y Fin. En modo manual las flechas sólo mueven el foco; Enter/Espacio activa." },
  { value: "a11y", label: "Accesibilidad", body: "role=tablist/tab/tabpanel, aria-selected, aria-controls, aria-orientation y roving tabindex." },
  { value: "limites", label: "Límites", body: "Los subcomponentes fuera de Root lanzan un error explícito; el estado vacío lo resuelve el consumidor." },
];

export function TabsPlayground() {
  const { reportInteraction } = useHost();
  const log = useEventLog();
  const [mode, setMode] = useState<Mode>("uncontrolled");
  const [value, setValue] = useState<Topic>("api");
  const [lastEmitted, setLastEmitted] = useState<Topic | null>(null);
  const [variant, setVariant] = useState<TabsVariant>("pill");
  const [size, setSize] = useState<TabsSize>("md");
  const [orientation, setOrientation] = useState<TabsOrientation>("horizontal");
  const [activation, setActivation] = useState<TabsActivation>("automatic");
  const [disabled, setDisabled] = useState(false);
  const [disableSecond, setDisableSecond] = useState(false);
  const [count, setCount] = useState<Count>("5");
  const firstTrigger = useRef<HTMLButtonElement>(null);

  const items = TOPICS.slice(0, Number(count));
  const controlled = mode === "controlled";

  const prop = <T,>(name: string, setter: (v: T) => void) => (v: T) => {
    setter(v);
    log.push(`prop ${name}`, String(v));
    reportInteraction("tabs-playground-prop", `${name}=${String(v)}`);
  };

  const onValueChange = (next: Topic, { reason }: { reason: ChangeReason }) => {
    log.push("onValueChange", `${next} · reason=${reason}`);
    setLastEmitted(next);
    if (controlled) setValue(next);
  };

  const rootProps = {
    ...(controlled ? { value } : { defaultValue: "api" as Topic }),
    orientation,
    activationMode: activation,
    variant,
    size,
    disabled,
    onValueChange: "ƒ (value, { reason })",
  };
  const valueHasTab = items.some((i) => i.value === value);

  const preview = (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented<Mode>
          label="Modo"
          value={mode}
          onChange={prop("mode", setMode)}
          options={[
            { value: "uncontrolled", label: "No controlado" },
            { value: "controlled", label: "Controlado" },
          ]}
        />
        <Segmented<Count> label="Pestañas" value={count} onChange={prop("items", setCount)} options={(["0", "1", "3", "5"] as const).map((c) => ({ value: c, label: c }))} />
        <Segmented<TabsVariant>
          label="variant"
          value={variant}
          onChange={prop("variant", setVariant)}
          options={[
            { value: "pill", label: "pill" },
            { value: "underline", label: "underline" },
          ]}
        />
        <Segmented<TabsSize>
          label="size"
          value={size}
          onChange={prop("size", setSize)}
          options={[
            { value: "sm", label: "sm" },
            { value: "md", label: "md" },
          ]}
        />
        <Segmented<TabsOrientation>
          label="orientation"
          value={orientation}
          onChange={prop("orientation", setOrientation)}
          options={[
            { value: "horizontal", label: "horizontal" },
            { value: "vertical", label: "vertical" },
          ]}
        />
        <Segmented<TabsActivation>
          label="activationMode"
          value={activation}
          onChange={prop("activationMode", setActivation)}
          options={[
            { value: "automatic", label: "automatic" },
            { value: "manual", label: "manual" },
          ]}
        />
        <Switch label="disabled (Root)" checked={disabled} onChange={prop("disabled", setDisabled)} />
        <Switch label="Deshabilitar 2.ª pestaña" checked={disableSecond} onChange={prop("trigger[1].disabled", setDisableSecond)} />
      </div>

      <div className="rounded-md border border-dashed border-border-strong p-3 sm:p-4">
        {items.length === 0 ? (
          <p role="status" className="text-sm text-muted-foreground">
            Sin pestañas. El componente no inventa un estado vacío: lo decide el consumidor (aquí, este mensaje).
          </p>
        ) : (
          // key={mode}: cambiar entre controlado y no controlado en caliente es un error de uso; se remonta.
          <Tabs.Root<Topic>
            key={mode}
            {...(controlled ? { value } : {})}
            defaultValue="api"
            onValueChange={onValueChange}
            orientation={orientation}
            activationMode={activation}
            variant={variant}
            size={size}
            disabled={disabled}
          >
            <Tabs.List label="Temas del componente Tabs">
              {items.map((t, i) => (
                <Tabs.Trigger key={t.value} value={t.value} disabled={i === 1 && disableSecond} ref={i === 0 ? firstTrigger : undefined}>
                  {t.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            {items.map((t) => (
              <Tabs.Panel key={t.value} value={t.value}>
                <p className={`rounded-md bg-surface-2 p-3 text-sm text-foreground ${orientation === "horizontal" ? "mt-3" : ""}`}>{t.body}</p>
              </Tabs.Panel>
            ))}
          </Tabs.Root>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={items.length === 0}
          onClick={() => {
            firstTrigger.current?.focus();
            log.push("ref.current.focus()", "primer Trigger (ref como prop, sin forwardRef)");
          }}
        >
          Enfocar 1.ª pestaña vía ref
        </Button>
        {controlled
          ? TOPICS.slice(0, 3).map((t) => (
              <Button
                key={t.value}
                variant="outline"
                onClick={() => {
                  setValue(t.value);
                  log.push("setState del padre", `${t.value} (no emite onValueChange)`);
                }}
              >
                value = “{t.value}”
              </Button>
            ))
          : null}
      </div>
    </div>
  );

  const inspector = (
    <>
      <Panel tour="demo-props" title="Props">
        <JsonView label="Props actuales de Tabs.Root" value={{ "Tabs.Root": rootProps, "Tabs.Trigger[]": items.map((t, i) => ({ value: t.value, disabled: i === 1 && disableSecond })) }} />
      </Panel>
      <Panel
        title="Eventos"
        actions={
          <button type="button" onClick={log.clear} className="text-xs text-muted-foreground underline">
            Limpiar
          </button>
        }
      >
        <EventLog entries={log.entries} label="Eventos emitidos por Tabs" empty="Interactúa con las pestañas (ratón o teclado)." />
      </Panel>
      <Panel title="Estado actual">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Dueño del valor</dt>
          <dd className="text-foreground">{controlled ? "padre (useState)" : "Tabs.Root (estado interno)"}</dd>
          <dt className="text-muted-foreground">Valor</dt>
          <dd className="font-mono text-foreground">
            {controlled ? value : `no observable desde fuera · último emitido: ${lastEmitted ?? "—"}`}
          </dd>
          <dt className="text-muted-foreground">Coherencia</dt>
          <dd className="text-foreground">
            {items.length === 0 ? "sin pestañas" : controlled && !valueHasTab ? "el valor no tiene pestaña: ningún panel visible" : "ok"}
          </dd>
        </dl>
      </Panel>
    </>
  );

  return (
    <DemoFrame
      id="tabs-playground"
      title="Tabs: compound component genérico"
      summary={
        <>
          Cambia props y modo; usa ratón o teclado (←/→ o ↑/↓ según orientación, Inicio, Fin). El inspector refleja las props que recibe{" "}
          <code>Tabs.Root</code>, los callbacks emitidos y quién es dueño del estado.
        </>
      }
      preview={preview}
      inspector={inspector}
      sources={[
        { path: "shared/ui/Tabs.tsx", code: tabsSrc },
        { path: "shared/hooks/useControllableState.ts", code: controllableSrc },
        { path: "features/components/TabsPlayground.tsx", code: playgroundSrc },
      ]}
      decision={{
        problem: "Un componente de pestañas configurado por props (array de items) no permite al consumidor cambiar la estructura ni el contenido de cada pestaña.",
        decision: "Compound component con Context privado, genérico en el tipo del valor y con un hook que unifica modo controlado y no controlado.",
        tradeoffs: [
          "Los subcomponentes dependen del Root: error explícito si falta",
          "El roving tabindex consulta el DOM en vez de mantener un registro de triggers",
          "En modo controlado, un value sin pestaña deja la lista sin panel visible",
        ],
      }}
    />
  );
}
