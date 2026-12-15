"use client";

import { EVIDENCE_LABEL, type EvidenceLevel } from "@portfolio/content";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EvidenceBadge } from "@/components/ui/evidence";
import { Tabs } from "@/components/ui/tabs";

type Spec = {
  id: string;
  name: string;
  kind: "Componente" | "Patrón nativo";
  file: string;
  a11y: string[];
};

/** Ficha de componente: preview interactivo, props actuales, accesibilidad y uso generado desde las props. */
function Specimen({ spec, controls, preview, props, code }: { spec: Spec; controls?: ReactNode; preview: ReactNode; props: Record<string, unknown>; code: string }) {
  return (
    <section id={`ds-${spec.id}`} aria-labelledby={`ds-${spec.id}-t`} className="scroll-mt-24 rounded-lg border border-border bg-surface" data-component={`${spec.name} · ${spec.file}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-3">
        <h3 id={`ds-${spec.id}-t`} className="font-semibold text-foreground">{spec.name}</h3>
        <span className="font-mono text-[0.6875rem] text-muted-foreground">
          {spec.kind} · {spec.file}
        </span>
      </header>
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4 p-4">
          {controls ? <div className="flex flex-wrap items-end gap-3 text-sm">{controls}</div> : null}
          <div className="surface-technical grid min-h-32 place-items-center rounded-md border border-border p-6">{preview}</div>
        </div>
        <div className="grid content-start gap-3 border-t border-border p-4 lg:border-l lg:border-t-0">
          <div>
            <p className="eyebrow">Props actuales</p>
            <pre tabIndex={0} className="mt-1 overflow-x-auto rounded-sm bg-background p-2 font-mono text-[0.6875rem] text-foreground">{JSON.stringify(props, null, 2)}</pre>
          </div>
          <div>
            <p className="eyebrow">Uso</p>
            <pre tabIndex={0} className="mt-1 overflow-x-auto rounded-sm bg-background p-2 font-mono text-[0.6875rem] text-foreground">{code}</pre>
          </div>
          <div>
            <p className="eyebrow">Accesibilidad</p>
            <ul className="mt-1 grid gap-1 text-xs text-muted-foreground">
              {spec.a11y.map((a) => <li key={a}>· {a}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="min-h-9 rounded-md border border-border-strong bg-background px-2 text-sm text-foreground">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex min-h-9 items-center gap-2 text-sm text-foreground">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
      {label}
    </label>
  );
}

const VARIANTS = ["primary", "secondary", "outline", "ghost"] as const satisfies readonly ButtonVariant[];
const LEVELS = ["professional", "complementary", "skill", "demo"] as const satisfies readonly EvidenceLevel[];

function ButtonSpec() {
  const [variant, setVariant] = useState<ButtonVariant>("primary");
  const [disabled, setDisabled] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <Specimen
      spec={{ id: "button", name: "Button", kind: "Componente", file: "components/ui/button.tsx", a11y: ["<button> nativo: Enter y Espacio sin JS propio", "Foco visible con anillo de token --color-ring", "disabled real (no sólo visual): sale del orden de tabulación"] }}
      controls={<><Select label="variant" value={variant} options={VARIANTS} onChange={setVariant} /><Toggle label="disabled" checked={disabled} onChange={setDisabled} /></>}
      preview={<Button variant={variant} disabled={disabled} onClick={() => setClicks((c) => c + 1)}>Acción · {clicks}</Button>}
      props={{ variant, disabled }}
      code={`<Button variant="${variant}"${disabled ? " disabled" : ""} onClick={…}>\n  Acción\n</Button>`}
    />
  );
}

function BadgeSpec() {
  const [level, setLevel] = useState<EvidenceLevel>("professional");
  const [short, setShort] = useState(true);
  return (
    <Specimen
      spec={{ id: "badge", name: "EvidenceBadge", kind: "Componente", file: "components/ui/evidence.tsx", a11y: ["Versión corta visible; etiqueta completa para lectores de pantalla", "El color nunca es el único indicador: siempre hay texto"] }}
      controls={<><Select label="level" value={level} options={LEVELS} onChange={setLevel} /><Toggle label="short" checked={short} onChange={setShort} /></>}
      preview={<EvidenceBadge level={level} short={short} />}
      props={{ level, short, label: EVIDENCE_LABEL[level] }}
      code={`<EvidenceBadge level="${level}"${short ? "" : " short={false}"} />`}
    />
  );
}

function CardSpec() {
  const [interactive, setInteractive] = useState(true);
  return (
    <Specimen
      spec={{ id: "card", name: "Card", kind: "Componente", file: "components/ui/card.tsx", a11y: ["<article> con título jerárquico configurable (as=h2|h3|h4)", "La elevación al hover sólo usa transform y sombra"] }}
      controls={<Toggle label="interactive" checked={interactive} onChange={setInteractive} />}
      preview={
        <Card interactive={interactive} className="w-full max-w-sm">
          <CardTitle>Integración entre cores</CardTitle>
          <CardDescription>Sincronización por REST y Service Bus.</CardDescription>
        </Card>
      }
      props={{ interactive }}
      code={`<Card${interactive ? " interactive" : ""}>\n  <CardTitle>…</CardTitle>\n  <CardDescription>…</CardDescription>\n</Card>`}
    />
  );
}

function TabsSpec() {
  const [count, setCount] = useState(3);
  const items = Array.from({ length: count }, (_, i) => ({ id: `t${i}`, label: `Pestaña ${i + 1}`, content: <p className="text-sm text-foreground">Contenido del panel {i + 1}.</p> }));
  return (
    <Specimen
      spec={{ id: "tabs", name: "Tabs", kind: "Componente", file: "components/ui/tabs.tsx", a11y: ["Patrón WAI-ARIA tabs: flechas, Home y End", "Paneles inactivos con hidden (fuera del árbol de accesibilidad)", "Un único tabulador para la lista (roving tabindex)"] }}
      controls={<Select label="items" value={String(count) as "2" | "3" | "5"} options={["2", "3", "5"] as const} onChange={(v) => setCount(Number(v))} />}
      preview={<div className="w-full"><Tabs key={count} items={items} label="Ejemplo de pestañas" /></div>}
      props={{ items: `${count} × { id, label, content }`, label: "Ejemplo de pestañas" }}
      code={`<Tabs label="…" items={[\n  { id: "a", label: "…", content: <… /> },\n]} />`}
    />
  );
}

function DialogSpec() {
  const ref = useRef<HTMLDialogElement>(null);
  const [placement, setPlacement] = useState<"modal" | "drawer">("modal");
  const [last, setLast] = useState("—");
  const titleId = useId();
  return (
    <Specimen
      spec={{ id: "dialog", name: "Dialog / Drawer", kind: "Patrón nativo", file: "<dialog> + showModal()", a11y: ["showModal(): capa superior, inert en el resto y foco atrapado sin JS propio", "Escape cierra y el foco vuelve al disparador", "aria-labelledby apunta al título"] }}
      controls={<Select label="placement" value={placement} options={["modal", "drawer"] as const} onChange={setPlacement} />}
      preview={
        <>
          <Button variant="secondary" onClick={() => ref.current?.showModal()}>Abrir {placement}</Button>
          <span className="ml-3 font-mono text-xs text-muted-foreground">returnValue: {last}</span>
          <dialog
            ref={ref}
            aria-labelledby={titleId}
            onClose={(e) => setLast(e.currentTarget.returnValue || "escape")}
            className={`border border-border bg-surface p-0 text-foreground shadow-lg backdrop:bg-[var(--color-overlay)] ${placement === "drawer" ? "m-0 ml-auto h-dvh max-h-none w-[min(24rem,100vw)] rounded-none" : "m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg"}`}
          >
            <form method="dialog" className="grid gap-4 p-5">
              <h4 id={titleId} className="text-lg font-semibold">Confirmar cambio</h4>
              <p className="text-sm text-muted-foreground">El formulario method=&quot;dialog&quot; cierra y devuelve el valor del botón pulsado.</p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" type="submit" value="cancel">Cancelar</Button>
                <Button type="submit" value="ok">Aceptar</Button>
              </div>
            </form>
          </dialog>
        </>
      }
      props={{ placement, returnValue: last }}
      code={`<dialog ref={ref} aria-labelledby={id}>\n  <form method="dialog">…</form>\n</dialog>\nref.current.showModal();`}
    />
  );
}

function AccordionSpec() {
  const [exclusive, setExclusive] = useState(true);
  const name = useId();
  return (
    <Specimen
      spec={{ id: "accordion", name: "Accordion", kind: "Patrón nativo", file: "<details name>", a11y: ["<summary> es un botón accesible por defecto", "name compartido: exclusivo sin JS (un abierto a la vez)", "El contenido cerrado no se lee pero sí se encuentra con Ctrl+F (find-in-page)"] }}
      controls={<Toggle label="exclusivo (name)" checked={exclusive} onChange={setExclusive} />}
      preview={
        <div className="w-full max-w-md divide-y divide-border rounded-md border border-border bg-background">
          {["Contratos", "Tokens", "Despliegue"].map((t) => (
            <details key={t} name={exclusive ? name : undefined} className="group px-4 py-3">
              <summary className="cursor-pointer list-none text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>
                {t}
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">Detalle de {t.toLowerCase()}.</p>
            </details>
          ))}
        </div>
      }
      props={{ exclusive }}
      code={`<details${exclusive ? ' name="grupo"' : ""}>\n  <summary>…</summary>\n  …\n</details>`}
    />
  );
}

function TooltipSpec() {
  return (
    <Specimen
      spec={{ id: "tooltip", name: "Tooltip", kind: "Patrón nativo", file: "globals.css · .tooltip-host", a11y: ["Aparece con hover y con foco (:focus-within)", "Contenido decorativo aria-hidden; el texto real va en sr-only del disparador", "Sólo transform y opacity"] }}
      preview={
        <span className="tooltip-host relative inline-block">
          <button type="button" className="rounded-full border border-border-strong px-3 py-1.5 text-sm">
            Spring Boot<span className="sr-only">: experiencia profesional en Nelumbo Consultores</span>
          </button>
          <span aria-hidden="true" className="tooltip pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-56 rounded-md bg-surface-inverse px-3 py-2 text-xs text-inverse-foreground shadow-lg">Profesional · Nelumbo Consultores</span>
        </span>
      }
      props={{}}
      code={`<span className="tooltip-host relative">\n  <button>…<span className="sr-only">texto</span></button>\n  <span aria-hidden className="tooltip …">texto</span>\n</span>`}
    />
  );
}

function ToastSpec() {
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: "success" | "danger" }[]>([]);
  const [tone, setTone] = useState<"success" | "danger">("success");
  const seq = useRef(0);
  useEffect(() => {
    if (!toasts.length) return;
    const t = window.setTimeout(() => setToasts((all) => all.slice(1)), 4000);
    return () => window.clearTimeout(t);
  }, [toasts]);
  return (
    <Specimen
      spec={{ id: "toast", name: "Toast", kind: "Patrón nativo", file: "role=status · aria-live", a11y: ["Región aria-live=polite: se anuncia sin robar el foco", "Errores con tono de token danger y texto explícito", "Se descarta a los 4 s o con el botón"] }}
      controls={<Select label="tone" value={tone} options={["success", "danger"] as const} onChange={setTone} />}
      preview={
        <div className="grid w-full justify-items-center gap-3">
          <Button variant="outline" onClick={() => setToasts((t) => [...t, { id: ++seq.current, tone, text: tone === "success" ? "Configuración guardada" : "No se pudo validar el JSON" }])}>Emitir notificación</Button>
          <div role="status" aria-live="polite" className="grid w-full max-w-sm gap-2">
            {toasts.map((t) => (
              <div key={t.id} className={`pf-enter flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm text-foreground ${t.tone === "success" ? "border-success/40 bg-success-surface" : "border-danger/40 bg-danger-surface"}`}>
                {t.text}
                <button type="button" aria-label="Descartar" data-tip="Descartar" onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))} className="grid size-7 place-items-center rounded-full hover:bg-surface">×</button>
              </div>
            ))}
          </div>
        </div>
      }
      props={{ tone, visibles: toasts.length }}
      code={`<div role="status" aria-live="polite">\n  {toasts.map(t => <Toast key={t.id} {...t} />)}\n</div>`}
    />
  );
}

function FieldsSpec() {
  const [invalid, setInvalid] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const id = useId();
  return (
    <Specimen
      spec={{ id: "fields", name: "Input · Select · Checkbox · Radio", kind: "Patrón nativo", file: "controles nativos + tokens", a11y: ["<label> asociado a cada control", "Error: aria-invalid + aria-describedby al mensaje", "Objetivo táctil ≥ 40 px"] }}
      controls={<><Toggle label="invalid" checked={invalid} onChange={setInvalid} /><Toggle label="disabled" checked={disabled} onChange={setDisabled} /></>}
      preview={
        <div className="grid w-full max-w-sm gap-3 text-sm">
          <label className="grid gap-1">
            <span className="font-medium text-foreground">Correo</span>
            <input type="email" disabled={disabled} defaultValue="nombre@" aria-invalid={invalid} aria-describedby={invalid ? `${id}-err` : undefined} className={`min-h-10 rounded-md border bg-background px-3 text-foreground disabled:opacity-50 ${invalid ? "border-danger" : "border-border-strong"}`} />
            {invalid ? <span id={`${id}-err`} className="text-xs text-danger">Introduce un correo completo.</span> : null}
          </label>
          <label className="grid gap-1">
            <span className="font-medium text-foreground">Entorno</span>
            <select disabled={disabled} className="min-h-10 rounded-md border border-border-strong bg-background px-2 text-foreground disabled:opacity-50">
              <option>Desarrollo</option>
              <option>Producción</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-foreground"><input type="checkbox" disabled={disabled} className="size-4 accent-[var(--color-primary)]" defaultChecked /> Notificar</label>
          <fieldset className="flex gap-4" disabled={disabled}>
            <legend className="sr-only">Prioridad</legend>
            {["Alta", "Normal"].map((p, i) => <label key={p} className="inline-flex items-center gap-2 text-foreground"><input type="radio" name={`${id}-p`} defaultChecked={i === 1} className="size-4 accent-[var(--color-primary)]" /> {p}</label>)}
          </fieldset>
        </div>
      }
      props={{ invalid, disabled }}
      code={`<input aria-invalid={${invalid}}${invalid ? ` aria-describedby="err"` : ""}${disabled ? " disabled" : ""} />`}
    />
  );
}

function TableSpec() {
  const rows = [
    { app: "React", version: 19, port: 3001 },
    { app: "Vue", version: 3, port: 3002 },
    { app: "Svelte", version: 5, port: 3003 },
    { app: "Angular", version: 22, port: 3004 },
  ];
  const [sort, setSort] = useState<{ key: keyof (typeof rows)[number]; dir: "ascending" | "descending" }>({ key: "port", dir: "ascending" });
  const sorted = [...rows].sort((a, b) => (a[sort.key] < b[sort.key] ? -1 : 1) * (sort.dir === "ascending" ? 1 : -1));
  const head = (key: typeof sort.key, label: string) => (
    <th scope="col" aria-sort={sort.key === key ? sort.dir : "none"} className="px-3 py-2">
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key && s.dir === "ascending" ? "descending" : "ascending" }))} className="font-medium">
        {label} <span aria-hidden="true">{sort.key === key ? (sort.dir === "ascending" ? "↑" : "↓") : "↕"}</span>
      </button>
    </th>
  );
  return (
    <Specimen
      spec={{ id: "table", name: "Table", kind: "Patrón nativo", file: "<table> + aria-sort", a11y: ["Cabeceras con scope y botón de orden", "aria-sort refleja el orden activo", "Contenedor con scroll propio en móvil (overflow-x)"] }}
      preview={
        <div className="w-full overflow-x-auto rounded-md border border-border bg-background">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Microfrontends y puertos de desarrollo</caption>
            <thead className="bg-surface-2 text-xs text-muted-foreground"><tr>{head("app", "App")}{head("version", "Versión")}{head("port", "Puerto")}</tr></thead>
            <tbody className="font-mono text-xs">
              {sorted.map((r) => <tr key={r.app} className="border-t border-border"><td className="px-3 py-2">{r.app}</td><td className="px-3 py-2">{r.version}</td><td className="px-3 py-2">{r.port}</td></tr>)}
            </tbody>
          </table>
        </div>
      }
      props={{ sortKey: sort.key, direction: sort.dir }}
      code={`<th scope="col" aria-sort="${sort.dir}">\n  <button onClick={…}>…</button>\n</th>`}
    />
  );
}

function SkeletonSpec() {
  const [loading, setLoading] = useState(true);
  return (
    <Specimen
      spec={{ id: "skeleton", name: "Skeleton", kind: "Patrón nativo", file: "globals.css · .skeleton", a11y: ["El contenedor anuncia aria-busy mientras carga", "Las formas son decorativas (aria-hidden)", "Con movimiento reducido no hay brillo animado"] }}
      controls={<Toggle label="loading" checked={loading} onChange={setLoading} />}
      preview={
        <div aria-busy={loading} className="grid w-full max-w-sm gap-2">
          {loading ? (
            <>
              <div aria-hidden="true" className="skeleton h-4 w-24 rounded-sm" />
              <div aria-hidden="true" className="skeleton h-8 w-3/4 rounded-md" />
              <div aria-hidden="true" className="skeleton h-20 rounded-lg" />
            </>
          ) : (
            <Card><CardTitle>Contenido cargado</CardTitle><CardDescription>Mismo tamaño que el esqueleto: sin desplazamiento (CLS).</CardDescription></Card>
          )}
        </div>
      }
      props={{ loading }}
      code={`<div aria-busy={${loading}}>\n  {loading ? <div aria-hidden className="skeleton h-4" /> : <Card … />}\n</div>`}
    />
  );
}

export const GALLERY = ["button", "badge", "card", "tabs", "dialog", "accordion", "tooltip", "toast", "fields", "table", "skeleton"] as const;

export function ComponentGallery() {
  return (
    <div className="grid gap-5">
      <ButtonSpec />
      <BadgeSpec />
      <CardSpec />
      <TabsSpec />
      <DialogSpec />
      <AccordionSpec />
      <TooltipSpec />
      <ToastSpec />
      <FieldsSpec />
      <TableSpec />
      <SkeletonSpec />
    </div>
  );
}
