import { useId, type ReactNode, type Ref } from "react";

/** Interruptor accesible sobre un checkbox nativo (role="switch"): teclado y foco nativos. */
export function Switch({
  label,
  checked,
  onChange,
  disabled,
  hint,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-h-10 items-start gap-2">
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 shrink-0 accent-[var(--color-brand-ink)]"
      />
      <label htmlFor={id} className="text-sm text-foreground">
        {label}
        {hint ? (
          <span id={`${id}-hint`} className="block text-xs text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </label>
    </div>
  );
}

export type Option<T extends string> = { value: T; label: string; disabled?: boolean };

/**
 * Grupo de opciones exclusivas genérico en el tipo del valor: `onChange` recibe `T`,
 * no `string`. Usa radios nativos dentro de un fieldset (flechas del teclado nativas).
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={`relative inline-flex min-h-9 items-center rounded-full border px-3 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
              value === o.value ? "border-surface-inverse bg-surface-inverse text-inverse-foreground" : "border-border-strong text-foreground hover:bg-surface-2"
            } ${o.disabled ? "opacity-50" : ""}`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="pf-sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Bloque etiquetado (eyebrow + contenido) para paneles del inspector. */
/** `tour`: ancla estable para los recorridos guiados (data-tour). */
export function Panel({ title, children, actions, tour }: { title: string; children: ReactNode; actions?: ReactNode; tour?: string }) {
  return (
    <section data-tour={tour} className="lab-panel min-w-0 rounded-md border border-border bg-surface p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="pf-eyebrow">{title}</h4>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Vista JSON de sólo lectura con scroll propio. */
export function JsonView({ value, label }: { value: unknown; label: string }) {
  return (
    <pre tabIndex={0} aria-label={label} className="pf-code max-h-64 overflow-auto text-xs">
      <code>{JSON.stringify(value, null, 2)}</code>
    </pre>
  );
}

/** Contador de renders: recibe el ref devuelto por useRenderCount del componente medido. */
export function RenderBadge({ counterRef, label = "renders" }: { counterRef: Ref<HTMLSpanElement>; label?: string }) {
  return (
    <span data-tour="render-badge" className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
      {label}
      <span ref={counterRef} data-flash="" className="min-w-5 rounded-sm px-1 text-center text-foreground">
        0
      </span>
    </span>
  );
}
