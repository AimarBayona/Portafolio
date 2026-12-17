/* Formulario dinámico: renderiza las secciones de un FormDef con React Hook Form. La validación
   (resolver) y las utilidades viven en caseForm.ts. Sólo se muestra, valida y envía lo visible. */
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { matches, money, visibleFields } from "../domain/forms.js";
import type { FieldDef, FormValues, RepeatValue, SectionDef } from "../domain/types.js";
import { inputId, type CaseContext, type CaseForm } from "./caseForm.js";

/* ---------- Render ---------- */

type Form = UseFormReturn<CaseForm, CaseContext>;

export function FormSections({ form, sections }: { form: Form; sections: SectionDef[] }) {
  const data = useWatch({ control: form.control, name: "data" }) as FormValues;
  return (
    <div className="space-y-8">
      {sections
        .filter((s) => matches(s.visibleWhen, data))
        .map((s) => (
          <fieldset key={s.id} className="space-y-4">
            <legend className="text-lg font-semibold">{s.title}</legend>
            {s.description ? <p className="-mt-2 text-sm text-muted-foreground">{s.description}</p> : null}
            {s.repeatable ? <Repeatable form={form} section={s} scope={data} /> : <Grid form={form} fields={visibleFields(s, data)} prefix="data" />}
          </fieldset>
        ))}
    </div>
  );
}

function Grid({ form, fields, prefix }: { form: Form; fields: FieldDef[]; prefix: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <Field key={f.key} form={form} field={f} name={`${prefix}.${f.key}`} />
      ))}
    </div>
  );
}

function Repeatable({ form, section, scope }: { form: Form; section: SectionDef; scope: FormValues }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: `data.${section.id}` as never });
  const items = (scope[section.id] as RepeatValue | undefined) ?? [];
  const rep = section.repeatable!;
  const err = getError(form, `data.${section.id}`);
  const total = items.reduce((acc, it) => acc + (Number(it["cantidad"]) || 0) * (Number(it["precio"]) || 0), 0);
  return (
    <div className="space-y-4">
      {fields.map((row, i) => (
        <div key={row.id} className="card space-y-4 p-4">
          <div className="flex items-center justify-between">
            <p className="eyebrow">
              {rep.itemLabel} {i + 1}
            </p>
            {fields.length > rep.min ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(i)} aria-label={`Quitar ${rep.itemLabel.toLowerCase()} ${i + 1}`}>
                Quitar
              </button>
            ) : null}
          </div>
          <Grid form={form} fields={visibleFields(section, { ...scope, ...items[i] })} prefix={`data.${section.id}.${i}`} />
        </div>
      ))}
      {err ? (
        <p role="alert" className="text-sm text-danger">
          {err}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn btn-sm" disabled={fields.length >= rep.max} onClick={() => append({} as never)}>
          Añadir {rep.itemLabel.toLowerCase()}
        </button>
        <p className="text-sm">
          Total: <strong>{money(total)}</strong>
        </p>
      </div>
    </div>
  );
}

function getError(form: Form, name: string): string | undefined {
  let node: unknown = form.formState.errors;
  for (const p of name.split(".")) node = (node as Record<string, unknown> | undefined)?.[p];
  const m = (node as { message?: unknown } | undefined)?.message;
  return typeof m === "string" ? m : undefined;
}

function Field({ form, field: f, name }: { form: Form; field: FieldDef; name: string }) {
  const id = inputId(name);
  const err = getError(form, name);
  const describedBy = [f.help ? `${id}-help` : null, err ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, "aria-invalid": err ? true : undefined, "aria-describedby": describedBy, "aria-required": f.required || undefined } as const;
  const numeric = f.type === "number" || f.type === "currency";
  const reg = form.register(name as never, numeric ? { setValueAs: (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v)) } : {});

  if (f.type === "checkbox") {
    return (
      <div className={f.wide ? "sm:col-span-2" : ""}>
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-4 accent-[var(--color-primary-ink)]" {...common} {...reg} />
          {f.label}
        </label>
        {f.help ? <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">{f.help}</p> : null}
      </div>
    );
  }

  return (
    <div className={f.wide || f.type === "textarea" ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="label">
        {f.label}
        {f.required ? <span aria-hidden="true" className="text-danger"> *</span> : null}
      </label>
      {f.type === "select" ? (
        <select className="input" {...common} {...reg}>
          <option value="">Elige una opción</option>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : f.type === "textarea" ? (
        <textarea className="input" maxLength={f.maxLength} {...common} {...reg} />
      ) : (
        <input
          className="input"
          type={numeric ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : "text"}
          inputMode={numeric ? "numeric" : undefined}
          step={f.type === "currency" ? 1000 : numeric ? 1 : undefined}
          min={f.min}
          max={f.max ?? (f.type === "date" && f.notFuture ? new Date().toISOString().slice(0, 10) : undefined)}
          maxLength={f.maxLength}
          autoComplete="off"
          {...common}
          {...reg}
        />
      )}
      {f.help ? (
        <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">
          {f.help}
        </p>
      ) : null}
      {err ? (
        <p id={`${id}-err`} className="mt-1 text-sm text-danger">
          {err}
        </p>
      ) : null}
    </div>
  );
}

/** Resumen de errores enlazado a cada campo (WCAG 3.3.1). */
export function ErrorSummary({ form, show }: { form: Form; show: boolean }) {
  const flat: [string, string][] = [];
  const walk = (node: unknown, path: string) => {
    if (!node || typeof node !== "object") return;
    const m = (node as { message?: unknown }).message;
    if (typeof m === "string") flat.push([path, m]);
    for (const [k, v] of Object.entries(node)) if (k !== "message" && k !== "type" && k !== "ref" && k !== "types") walk(v, path ? `${path}.${k}` : k);
  };
  walk(form.formState.errors, "");
  if (!flat.length || !show) return null;
  return (
    <div role="alert" tabIndex={-1} id="error-summary" className="rounded-md border border-danger bg-danger-surface p-4 text-sm text-danger">
      <p className="font-medium">Revisa {flat.length === 1 ? "un campo" : `${flat.length} campos`}:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {flat.map(([path, m]) => (
          <li key={path}>
            <a className="underline" href={`#${inputId(path)}`}>
              {m}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
