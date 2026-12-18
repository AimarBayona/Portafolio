import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";
import { useLocalStorage } from "./useLocalStorage";
import { useSchemaForm, type FieldSchema, type FormModel } from "./useSchemaForm";

const schema: FieldSchema[] = [
  { name: "name", label: "Nombre", type: "text", required: true, minLength: 3 },
  { name: "email", label: "Correo", type: "email", required: true },
  { name: "kind", label: "Tipo", type: "select", required: true, options: [{ value: "integration", label: "Integración" }, { value: "bug", label: "Bug" }] },
  { name: "system", label: "Sistema", type: "text", required: true, showWhen: { field: "kind", equals: "integration" }, pattern: { regex: "^[\\p{L}\\p{N} ._-]+$", message: "Formato" } },
  { name: "volume", label: "Volumen", type: "number", min: 1, max: 10, showWhen: { field: "kind", equals: "integration" } },
];

describe("useSchemaForm", () => {
  it("valida obligatorios, longitud y correo", () => {
    const model = ref<FormModel>({ name: "ab", email: "x@", kind: null });
    const { errors, isValid } = useSchemaForm(ref(schema), model);
    expect(errors.value).toEqual({ name: "Mínimo 3 caracteres.", email: "Correo no válido.", kind: "Campo obligatorio." });
    expect(isValid.value).toBe(false);
  });

  it("los campos condicionales entran y salen de visibilidad, validación y payload", () => {
    const model = ref<FormModel>({ name: "Ana", email: "ana@example.com", kind: "bug", system: "", volume: null });
    const { visibleFields, errors, isValid, payload } = useSchemaForm(ref(schema), model);
    expect(visibleFields.value.map((f) => f.name)).toEqual(["name", "email", "kind"]);
    expect(isValid.value).toBe(true);
    expect(payload.value).toEqual({ name: "Ana", email: "ana@example.com", kind: "bug" });

    model.value.kind = "integration";
    expect(visibleFields.value.map((f) => f.name)).toContain("system");
    expect(errors.value["system"]).toBe("Campo obligatorio.");

    model.value.system = "Core de pólizas"; // acentos válidos (regex con flag u)
    model.value.volume = 50;
    expect(errors.value).toEqual({ volume: "Máximo 10." });
  });

  it("touchAll marca sólo los campos visibles y resetTouched los limpia", () => {
    const model = ref<FormModel>({ kind: "bug" });
    const { touched, touchAll, resetTouched } = useSchemaForm(ref(schema), model);
    touchAll();
    expect(Object.keys(touched).sort()).toEqual(["email", "kind", "name"]);
    resetTouched();
    expect(Object.keys(touched)).toEqual([]);
  });
});

describe("useLocalStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("persiste con debounce y restaura el valor", async () => {
    const { value } = useLocalStorage("k", { n: 0 }, { debounceMs: 100 });
    value.value.n = 1;
    await nextTick();
    expect(localStorage.getItem("k")).toBeNull();
    vi.advanceTimersByTime(100);
    expect(JSON.parse(localStorage.getItem("k")!)).toEqual({ n: 1 });
    expect(useLocalStorage("k", { n: 0 }).value.value).toEqual({ n: 1 });
  });

  it("tolera JSON corrupto y clear restaura el valor inicial sin mutarlo", () => {
    localStorage.setItem("k", "{corrupto");
    const initial = { n: 0 };
    const { value, clear } = useLocalStorage("k", initial);
    expect(value.value).toEqual({ n: 0 });
    value.value.n = 5;
    clear();
    expect(value.value).toEqual({ n: 0 });
    expect(initial.n).toBe(0);
    expect(localStorage.getItem("k")).toBeNull();
  });

  it("descartar no vuelve a guardar el borrador y savedAt sólo cambia tras escribir", async () => {
    const { value, savedAt, pending, clear } = useLocalStorage("k", { n: 0 }, { debounceMs: 100 });
    value.value.n = 3;
    await nextTick();
    expect(pending.value).toBe(true);
    expect(savedAt.value).toBeNull();
    vi.advanceTimersByTime(100);
    expect(savedAt.value).toBeInstanceOf(Date);
    clear();
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(localStorage.getItem("k")).toBeNull();
    expect(savedAt.value).toBeNull();
    expect(pending.value).toBe(false);
    // Tras descartar, una edición nueva sí se persiste.
    value.value.n = 4;
    await nextTick();
    vi.advanceTimersByTime(100);
    expect(JSON.parse(localStorage.getItem("k")!)).toEqual({ n: 4 });
  });
});
