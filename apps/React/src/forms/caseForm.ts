/* Lógica del formulario de expediente: tipos, resolver (mismo motor Zod que el servidor) y utilidades. */
import type { FieldErrors, Resolver } from "react-hook-form";
import { checkSupplierTaxId } from "../api/hooks.js";
import { pruneHidden, validateForm, visibleFields } from "../domain/forms.js";
import type { FieldValue, FormDef, FormValues, Priority, RepeatValue, SectionDef } from "../domain/types.js";

export type CaseForm = { title: string; priority: Priority; data: Record<string, FieldValue | RepeatValue> };

export const inputId = (name: string) => `f-${name.replace(/\./g, "-")}`;

const taxIdCache = new Map<string, string | null>();

async function taxIdError(value: string): Promise<string | null> {
  if (!taxIdCache.has(value)) {
    try {
      const r = await checkSupplierTaxId(value);
      taxIdCache.set(value, r.available ? null : (r.message ?? "No disponible."));
    } catch {
      return null; // Si la comprobación falla, decide el servidor al guardar.
    }
  }
  return taxIdCache.get(value) ?? null;
}

/** Convierte rutas planas (`items.0.precio`) en el árbol de errores que espera React Hook Form. */
function nest(flat: Record<string, string>): FieldErrors<CaseForm> {
  const root: Record<string, unknown> = {};
  for (const [path, message] of Object.entries(flat)) {
    const parts = path.split(".");
    let node = root;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) node[p] = { type: "validate", message };
      else node = (node[p] ??= /^\d+$/.test(parts[i + 1]!) ? [] : {}) as Record<string, unknown>;
    });
  }
  return root as FieldErrors<CaseForm>;
}

/** Contexto del resolver: el formulario vigente (cambia con la categoría). React Hook Form lo
    actualiza en cada render, así que el resolver siempre valida contra la definición actual. */
export type CaseContext = { def: FormDef | undefined };

export const caseResolver: Resolver<CaseForm, CaseContext> = async (values, context) => {
    const def = context?.def;
    const flat: Record<string, string> = {};
    const title = values.title.trim();
    if (title.length < 3) flat["title"] = "Escribe un título de al menos 3 caracteres.";
    if (title.length > 160) flat["title"] = "Máximo 160 caracteres.";
    if (def) {
      const data = values.data as FormValues;
      for (const [path, message] of Object.entries(validateForm(def, data))) flat[`data.${path}`] = message;
      const nit = data["nit"];
      const checks = def.sections.some((s) => s.fields.some((f) => f.asyncCheck === "supplierTaxId"));
      if (checks && !flat["data.nit"] && typeof nit === "string" && /^\d{9,10}$/.test(nit)) {
        const err = await taxIdError(nit);
        if (err) flat["data.nit"] = err;
      }
    }
    return Object.keys(flat).length ? { values: {}, errors: nest(flat) } : { values, errors: {} };
};

/** Valores listos para enviar: sin campos ocultos y con números como números. */
export function outgoing(def: FormDef, data: CaseForm["data"]): FormValues {
  return pruneHidden(def, data as FormValues);
}

/** Nombres de los campos visibles de unas secciones (para validar un paso). */
export function fieldNames(sections: SectionDef[], values: FormValues): string[] {
  const names: string[] = [];
  for (const s of sections) {
    if (s.repeatable) {
      const items = (values[s.id] as RepeatValue | undefined) ?? [];
      names.push(`data.${s.id}`);
      items.forEach((it, i) => visibleFields(s, { ...values, ...it }).forEach((f) => names.push(`data.${s.id}.${i}.${f.key}`)));
    } else {
      visibleFields(s, values).forEach((f) => names.push(`data.${f.key}`));
    }
  }
  return names;
}
