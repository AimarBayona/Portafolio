import { useState } from "react";
import { useHost } from "../../host/context";
import { useEventLog } from "../../shared/hooks/useEventLog";
import { Button } from "../../shared/ui/Button";
import { JsonView, Panel, Segmented, Switch } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { EventLog } from "../../shared/ui/EventLog";
import { Popover, type OpenReason, type PopoverAlign } from "./popover/Popover";
import popoverSrc from "./popover/Popover.tsx?raw";
import refsSrc from "../../shared/lib/refs.ts?raw";
import playgroundSrc from "./PopoverPlayground.tsx?raw";

export function PopoverPlayground() {
  const { reportInteraction } = useHost();
  const log = useEventLog();
  const [portal, setPortal] = useState(true);
  const [align, setAlign] = useState<PopoverAlign>("start");
  const [closeOnEscape, setCloseOnEscape] = useState(true);
  const [closeOnOutside, setCloseOnOutside] = useState(true);
  const [controlled, setControlled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastReason, setLastReason] = useState<OpenReason | null>(null);

  const change = (name: string, setter: (v: boolean) => void) => (v: boolean) => {
    setter(v);
    log.push(`prop ${name}`, String(v));
    reportInteraction("popover-playground-prop", `${name}=${v}`);
  };

  const onOpenChange = (next: boolean, { reason }: { reason: OpenReason }) => {
    log.push("onOpenChange", `${next} · reason=${reason}`);
    setLastReason(reason);
    if (controlled) setOpen(next);
  };

  const preview = (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Switch label="portal" hint="createPortal(…, document.body)" checked={portal} onChange={change("portal", setPortal)} />
        <Switch label="Controlado (open + onOpenChange)" checked={controlled} onChange={change("controlled", setControlled)} />
        <Switch label="closeOnEscape" checked={closeOnEscape} onChange={change("closeOnEscape", setCloseOnEscape)} />
        <Switch label="closeOnOutside" checked={closeOnOutside} onChange={change("closeOnOutside", setCloseOnOutside)} />
        <Segmented<PopoverAlign>
          label="align"
          value={align}
          onChange={(v) => {
            setAlign(v);
            log.push("prop align", v);
          }}
          options={[
            { value: "start", label: "start" },
            { value: "end", label: "end" },
          ]}
        />
      </div>

      {/* Contenedor con overflow:hidden y altura fija: sin portal, el popover queda recortado. */}
      <div className="h-28 overflow-hidden rounded-md border border-dashed border-border-strong p-3">
        <p className="mb-2 text-xs text-muted-foreground">Contenedor con overflow: hidden · altura 7rem</p>
        <Popover.Root
          key={controlled ? "c" : "u"}
          {...(controlled ? { open } : {})}
          onOpenChange={onOpenChange}
          portal={portal}
          align={align}
          closeOnEscape={closeOnEscape}
          closeOnOutside={closeOnOutside}
        >
          <Popover.Trigger>Opciones de despliegue</Popover.Trigger>
          <Popover.Content label="Opciones de despliegue">
            <p className="font-medium">Entorno destino</p>
            <p className="mt-1 text-muted-foreground">
              {portal ? "Renderizado en document.body: no lo recorta el contenedor." : "Renderizado dentro del contenedor: overflow lo recorta."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Popover.Close>Cerrar</Popover.Close>
            </div>
          </Popover.Content>
        </Popover.Root>
      </div>

      {controlled ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setOpen((o) => !o);
              log.push("setState del padre", "open alternado desde fuera");
            }}
          >
            Alternar desde el padre
          </Button>
        </div>
      ) : null}
    </div>
  );

  const inspector = (
    <>
      <Panel tour="demo-props" title="Props">
        <JsonView
          label="Props actuales de Popover.Root"
          value={{ ...(controlled ? { open } : { defaultOpen: false }), portal, align, closeOnEscape, closeOnOutside, onOpenChange: "ƒ (open, { reason })" }}
        />
      </Panel>
      <Panel
        title="Eventos"
        actions={
          <button type="button" onClick={log.clear} className="text-xs text-muted-foreground underline">
            Limpiar
          </button>
        }
      >
        <EventLog entries={log.entries} label="Eventos emitidos por Popover" empty="Abre y cierra con el botón, Escape, clic fuera o “Cerrar”." />
      </Panel>
      <Panel title="Estado actual">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Dueño</dt>
          <dd className="text-foreground">{controlled ? "padre" : "Popover.Root"}</dd>
          <dt className="text-muted-foreground">open</dt>
          <dd className="font-mono text-foreground">{controlled ? String(open) : "interno"}</dd>
          <dt className="text-muted-foreground">Último motivo</dt>
          <dd className="font-mono text-foreground">{lastReason ?? "—"}</dd>
          <dt className="text-muted-foreground">Nodo DOM</dt>
          <dd className="text-foreground">{portal ? "hijo de <body> (portal)" : "hijo del contenedor"}</dd>
        </dl>
      </Panel>
    </>
  );

  return (
    <DemoFrame
      id="popover-playground"
      title="Popover: portal, foco y motivos de cierre"
      summary="Activa y desactiva el portal para ver la diferencia dentro de un contenedor con overflow oculto. Cada cierre informa su motivo."
      preview={preview}
      inspector={inspector}
      sources={[
        { path: "features/components/popover/Popover.tsx", code: popoverSrc },
        { path: "shared/lib/refs.ts", code: refsSrc },
        { path: "features/components/PopoverPlayground.tsx", code: playgroundSrc },
      ]}
      decision={{
        problem: "Contenido flotante dentro de tarjetas con overflow oculto o stacking contexts propios queda recortado o detrás de otros elementos.",
        decision: "createPortal a document.body con posición calculada desde el trigger en useLayoutEffect (escritura directa de estilos, sin estado).",
        tradeoffs: [
          "La posición se recalcula en scroll/resize: listeners que hay que limpiar",
          "Al salir del árbol DOM, el CSS del contenedor ya no aplica",
          "No es modal: no atrapa el foco (para eso, <dialog> nativo)",
        ],
      }}
    />
  );
}
