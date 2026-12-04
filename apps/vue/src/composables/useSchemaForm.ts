import { computed, reactive, type Ref } from "vue";

/** Esquema declarativo de formulario (unión discriminada por `type`). */
type Base = {
  name: string;
  label: string;
  required?: boolean;
  help?: string;
  /** Visible sólo si se cumple la condición sobre otro campo. */
  showWhen?: { field: string; equals: string | boolean };
};

export type FieldSchema =
  | (Base & { type: "text" | "email"; minLength?: number; pattern?: { regex: string; message: string } })
  | (Base & { type: "number"; min?: number; max?: number })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  | (Base & { type: "checkbox" });

export type FormModel = Record<string, string | number | boolean | null>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateField(field: FieldSchema, value: FormModel[string]): string | null {
  const empty = value === null || value === "" || value === false;
  if (field.required && empty) return "Campo obligatorio.";
  if (empty) return null;
  switch (field.type) {
    case "email":
      return EMAIL.test(String(value)) ? null : "Correo no válido.";
    case "text":
      if (field.minLength && String(value).length < field.minLength) return `Mínimo ${field.minLength} caracteres.`;
      if (field.pattern && !new RegExp(field.pattern.regex, "u").test(String(value))) return field.pattern.message;
      return null;
    case "number": {
      const n = Number(value);
      if (Number.isNaN(n)) return "Debe ser un número.";
      if (field.min !== undefined && n < field.min) return `Mínimo ${field.min}.`;
      if (field.max !== undefined && n > field.max) return `Máximo ${field.max}.`;
      return null;
    }
    default:
      return null;
  }
}

/**
 * Motor de formulario dirigido por esquema. Todo el estado derivado (visibilidad,
 * errores, validez) es `computed`: no hay sincronización manual ni watchers de validación.
 */
export function useSchemaForm(schema: Ref<FieldSchema[]>, model: Ref<FormModel>) {
  const touched = reactive<Record<string, boolean>>({});

  const visibleFields = computed(() =>
    schema.value.filter((f) => !f.showWhen || model.value[f.showWhen.field] === f.showWhen.equals),
  );

  const errors = computed<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const f of visibleFields.value) {
      const e = validateField(f, model.value[f.name] ?? null);
      if (e) out[f.name] = e;
    }
    return out;
  });

  const isValid = computed(() => Object.keys(errors.value).length === 0);

  /** Sólo los valores de campos visibles: lo que realmente se enviaría. */
  const payload = computed(() => Object.fromEntries(visibleFields.value.map((f) => [f.name, model.value[f.name] ?? null])));

  const touchAll = () => visibleFields.value.forEach((f) => (touched[f.name] = true));
  const resetTouched = () => Object.keys(touched).forEach((k) => delete touched[k]);

  return { visibleFields, errors, isValid, payload, touched, touchAll, resetTouched };
}
