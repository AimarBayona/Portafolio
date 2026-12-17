import { z } from "zod";
import type { Condition, FieldDef, FieldValue, FormDef, FormValues, RepeatValue, SectionDef } from "./types.js";

/* ==========================================================================
   Motor de formularios: definiciones declarativas → visibilidad condicional,
   secciones repetibles, esquemas Zod generados y valores derivados.
   ========================================================================== */

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

export function lineTotal(items: RepeatValue | undefined, qty = "cantidad", price = "precio"): number {
  return (items ?? []).reduce((acc, it) => {
    const q = num(it[qty]);
    const p = num(it[price]);
    return acc + (Number.isFinite(q) && Number.isFinite(p) ? q * p : 0);
  }, 0);
}

export const FORMS: Record<string, FormDef> = {
  proveedor: {
    categoryId: "proveedor",
    sections: [
      {
        id: "empresa",
        title: "Empresa",
        fields: [
          { key: "razonSocial", label: "Razón social", type: "text", required: true, minLength: 3, wide: true },
          { key: "nit", label: "NIT", type: "text", required: true, pattern: { regex: "^\\d{9,10}$", message: "9 o 10 dígitos, sin puntos ni dígito de verificación." }, asyncCheck: "supplierTaxId", help: "Se comprueba que el proveedor no exista ya." },
          { key: "origen", label: "Origen", type: "select", required: true, options: ["Nacional", "Internacional"] },
          { key: "pais", label: "País", type: "text", required: true, visibleWhen: { field: "origen", equals: "Internacional" } },
          { key: "correo", label: "Correo de contacto", type: "email", required: true },
        ],
      },
      {
        id: "pago",
        title: "Pago",
        fields: [
          { key: "transferencia", label: "Pago por transferencia bancaria", type: "checkbox", wide: true },
          { key: "banco", label: "Banco", type: "select", required: true, options: ["Banco Andino", "Banco del Valle", "Cooperativa Central"], visibleWhen: { field: "transferencia", truthy: true } },
          { key: "cuenta", label: "Número de cuenta", type: "text", required: true, pattern: { regex: "^\\d{8,16}$", message: "Entre 8 y 16 dígitos." }, visibleWhen: { field: "transferencia", truthy: true } },
        ],
      },
    ],
  },
  compra: {
    categoryId: "compra",
    amount: { kind: "lines", section: "items", qty: "cantidad", price: "precio" },
    sections: [
      {
        id: "general",
        title: "Datos generales",
        fields: [
          { key: "centroCosto", label: "Centro de costo", type: "select", required: true, options: ["Operaciones", "Tecnología", "Comercial", "Talento humano", "Finanzas"] },
          { key: "urgente", label: "Compra urgente", type: "checkbox" },
          { key: "fechaRequerida", label: "Fecha requerida", type: "date", required: true, visibleWhen: { field: "urgente", truthy: true } },
          { key: "justificacion", label: "Justificación", type: "textarea", required: true, minLength: 20, maxLength: 600, wide: true },
        ],
      },
      {
        id: "items",
        title: "Artículos",
        description: "El total se calcula a partir de las líneas.",
        repeatable: { min: 1, max: 10, itemLabel: "Artículo" },
        fields: [
          { key: "descripcion", label: "Descripción", type: "text", required: true, minLength: 3, wide: true },
          { key: "cantidad", label: "Cantidad", type: "number", required: true, min: 1, max: 1000 },
          { key: "precio", label: "Precio unitario", type: "currency", required: true, min: 1000, max: 50_000_000 },
        ],
      },
    ],
  },
  reembolso: {
    categoryId: "reembolso",
    amount: { kind: "field", key: "importe" },
    sections: [
      {
        id: "gasto",
        title: "Gasto",
        fields: [
          { key: "fechaGasto", label: "Fecha del gasto", type: "date", required: true, notFuture: true },
          { key: "tipo", label: "Tipo de gasto", type: "select", required: true, options: ["Viaje", "Alimentación", "Formación", "Otro"] },
          { key: "destino", label: "Destino del viaje", type: "text", required: true, visibleWhen: { field: "tipo", equals: "Viaje" } },
          { key: "otroTipo", label: "Describe el tipo de gasto", type: "text", required: true, minLength: 5, visibleWhen: { field: "tipo", equals: "Otro" } },
          { key: "importe", label: "Importe", type: "currency", required: true, min: 1000, max: 5_000_000, help: "Hasta $5.000.000 por solicitud." },
          { key: "detalle", label: "Detalle", type: "textarea", maxLength: 400, wide: true },
        ],
      },
    ],
  },
  incidencia: {
    categoryId: "incidencia",
    sections: [
      {
        id: "incidencia",
        title: "Incidencia",
        fields: [
          { key: "sistema", label: "Sistema afectado", type: "select", required: true, options: ["Portal de clientes", "Facturación", "Inventario", "Nómina", "Correo corporativo"] },
          { key: "impacto", label: "Impacto", type: "select", required: true, options: ["Bajo", "Medio", "Alto"] },
          { key: "afectados", label: "Usuarios afectados", type: "number", required: true, min: 1, max: 100_000 },
          { key: "solucionTemporal", label: "¿Hay solución temporal?", type: "select", required: true, options: ["Sí", "No"], visibleWhen: { field: "impacto", equals: "Alto" } },
          { key: "pasos", label: "Pasos para reproducir", type: "textarea", required: true, minLength: 20, maxLength: 1000, wide: true },
        ],
      },
    ],
  },
  "datos-cliente": {
    categoryId: "datos-cliente",
    sections: [
      {
        id: "cliente",
        title: "Cliente",
        fields: [
          { key: "cliente", label: "Código de cliente", type: "text", required: true, pattern: { regex: "^CL-\\d{5}$", message: "Formato CL-00000." } },
          { key: "campo", label: "Dato a actualizar", type: "select", required: true, options: ["Dirección", "Teléfono", "Correo"] },
          { key: "nuevaDireccion", label: "Nueva dirección", type: "text", required: true, minLength: 8, visibleWhen: { field: "campo", equals: "Dirección" }, wide: true },
          { key: "nuevoTelefono", label: "Nuevo teléfono", type: "text", required: true, pattern: { regex: "^\\+?\\d{7,13}$", message: "Entre 7 y 13 dígitos." }, visibleWhen: { field: "campo", equals: "Teléfono" } },
          { key: "nuevoCorreo", label: "Nuevo correo", type: "email", required: true, visibleWhen: { field: "campo", equals: "Correo" } },
          { key: "motivo", label: "Motivo", type: "textarea", required: true, minLength: 10, maxLength: 300, wide: true },
        ],
      },
    ],
  },
};

export function matches(cond: Condition | undefined, scope: Record<string, unknown>): boolean {
  if (!cond) return true;
  const v = scope[cond.field] as FieldValue;
  if (cond.truthy !== undefined) return Boolean(v) === cond.truthy;
  if (cond.in) return cond.in.includes(v);
  return v === cond.equals;
}

export const visibleFields = (s: SectionDef, scope: Record<string, unknown>) => s.fields.filter((f) => matches(f.visibleWhen, scope));
export const visibleSections = (d: FormDef, v: FormValues) => d.sections.filter((s) => matches(s.visibleWhen, v));

/** Esquema Zod de un campo. Los vacíos llegan como "" o undefined. */
export function fieldSchema(f: FieldDef, today = new Date()): z.ZodType {
  const empty = (v: unknown) => v === undefined || v === null || v === "" || v === false;
  const req = `${f.label} es obligatorio.`;
  return z.unknown().superRefine((raw, ctx) => {
    if (empty(raw)) {
      if (f.required && f.type !== "checkbox") ctx.addIssue({ code: "custom", message: req });
      return;
    }
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    switch (f.type) {
      case "number":
      case "currency": {
        const n = num(raw);
        if (!Number.isFinite(n)) return issue("Escribe un número.");
        if (f.type === "number" && !Number.isInteger(n)) return issue("Debe ser un número entero.");
        if (f.min !== undefined && n < f.min) return issue(`Mínimo ${f.type === "currency" ? money(f.min) : f.min}.`);
        if (f.max !== undefined && n > f.max) return issue(`Máximo ${f.type === "currency" ? money(f.max) : f.max}.`);
        return;
      }
      case "email":
        if (!z.email().safeParse(String(raw).trim()).success) issue("Correo no válido (nombre@dominio.com).");
        return;
      case "date": {
        const d = new Date(`${String(raw)}T00:00:00`);
        if (Number.isNaN(d.getTime())) return issue("Fecha no válida.");
        if (f.notFuture && d.getTime() > today.getTime()) issue("No puede ser una fecha futura.");
        return;
      }
      default: {
        const s = String(raw).trim();
        if (f.minLength && s.length < f.minLength) return issue(`Mínimo ${f.minLength} caracteres.`);
        if (f.maxLength && s.length > f.maxLength) return issue(`Máximo ${f.maxLength} caracteres.`);
        if (f.pattern && !new RegExp(f.pattern.regex).test(s)) return issue(f.pattern.message);
        if (f.options && f.type === "select" && !f.options.includes(s)) issue("Elige una opción de la lista.");
      }
    }
  });
}

export type FormErrors = Record<string, string>;

/** Ruta de un campo: `clave` o `seccion.indice.clave` en secciones repetibles. */
export const pathOf = (section: SectionDef, key: string, index?: number) => (section.repeatable ? `${section.id}.${index}.${key}` : key);

/** Valida sólo lo visible; los campos ocultos no bloquean ni se envían. */
export function validateForm(def: FormDef, values: FormValues, today = new Date()): FormErrors {
  const errors: FormErrors = {};
  for (const s of visibleSections(def, values)) {
    if (s.repeatable) {
      const items = (values[s.id] as RepeatValue | undefined) ?? [];
      if (items.length < s.repeatable.min) errors[s.id] = `Añade al menos ${s.repeatable.min} ${s.repeatable.itemLabel.toLowerCase()}.`;
      items.forEach((item, i) => {
        for (const f of visibleFields(s, { ...values, ...item })) {
          const r = fieldSchema(f, today).safeParse(item[f.key]);
          if (!r.success) errors[pathOf(s, f.key, i)] = r.error.issues[0]?.message ?? "Valor no válido.";
        }
      });
      continue;
    }
    for (const f of visibleFields(s, values)) {
      const r = fieldSchema(f, today).safeParse(values[f.key]);
      if (!r.success) errors[f.key] = r.error.issues[0]?.message ?? "Valor no válido.";
    }
  }
  return errors;
}

/** Elimina los valores de campos ocultos antes de guardar: lo que no se ve, no se envía. */
export function pruneHidden(def: FormDef, values: FormValues): FormValues {
  const out: FormValues = {};
  for (const s of visibleSections(def, values)) {
    if (s.repeatable) {
      const items = (values[s.id] as RepeatValue | undefined) ?? [];
      out[s.id] = items.map((it) => Object.fromEntries(visibleFields(s, { ...values, ...it }).map((f) => [f.key, it[f.key]])));
      continue;
    }
    for (const f of visibleFields(s, values)) if (values[f.key] !== undefined) out[f.key] = values[f.key];
  }
  return out;
}

export const money = (n: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

/** Importe derivado según la regla declarativa del formulario. */
export function computeAmount(def: FormDef | undefined, v: FormValues): number | null {
  const rule = def?.amount;
  if (!rule) return null;
  if (rule.kind === "lines") return lineTotal(v[rule.section] as RepeatValue | undefined, rule.qty, rule.price);
  const n = num(v[rule.key]);
  return Number.isFinite(n) ? n : null;
}