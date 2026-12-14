/**
 * Validador de esquemas mínimo y tipado, sin dependencias. Cada esquema conoce su tipo de
 * entrada (lo que guarda el formulario) y de salida (el valor ya validado y convertido):
 * `Infer<typeof schema>` deriva ambos sin escribir tipos a mano.
 */
export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

export type Schema<In, Out> = {
  parse: (input: In) => ParseResult<Out>;
};

type Rule<T> = (value: T) => string | null;

function run<T>(value: T, rules: Rule<T>[]): ParseResult<T> {
  for (const rule of rules) {
    const error = rule(value);
    if (error) return { ok: false, error };
  }
  return { ok: true, value };
}

// ─────────────────────────────── Primitivos ───────────────────────────────

export type StringSchema = Schema<string, string> & {
  required: (message?: string) => StringSchema;
  min: (n: number, message?: string) => StringSchema;
  max: (n: number, message?: string) => StringSchema;
  email: (message?: string) => StringSchema;
  pattern: (re: RegExp, message: string) => StringSchema;
};

function stringSchema(rules: Rule<string>[]): StringSchema {
  const add = (rule: Rule<string>) => stringSchema([...rules, rule]);
  // Salvo `required`, las reglas no se aplican a un valor vacío (campo opcional).
  const ifFilled = (rule: Rule<string>): Rule<string> => (v) => (v === "" ? null : rule(v));
  return {
    parse: (input) => run(input.trim(), rules),
    required: (message = "Campo obligatorio") => add((v) => (v === "" ? message : null)),
    min: (n, message = `Mínimo ${n} caracteres`) => add(ifFilled((v) => (v.length >= n ? null : message))),
    max: (n, message = `Máximo ${n} caracteres`) => add(ifFilled((v) => (v.length <= n ? null : message))),
    email: (message = "Correo no válido") => add(ifFilled((v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : message))),
    pattern: (re, message) => add(ifFilled((v) => (re.test(v) ? null : message))),
  };
}

export type NumberSchema = Schema<string, number> & {
  int: (message?: string) => NumberSchema;
  min: (n: number, message?: string) => NumberSchema;
  max: (n: number, message?: string) => NumberSchema;
};

/** Número introducido como texto: se convierte y luego se valida. */
function numberSchema(rules: Rule<number>[]): NumberSchema {
  const add = (rule: Rule<number>) => numberSchema([...rules, rule]);
  return {
    parse: (input) => {
      const raw = input.trim();
      if (raw === "") return { ok: false, error: "Campo obligatorio" };
      const n = Number(raw.replace(",", "."));
      if (!Number.isFinite(n)) return { ok: false, error: "Debe ser un número" };
      return run(n, rules);
    },
    int: (message = "Debe ser un número entero") => add((n) => (Number.isInteger(n) ? null : message)),
    min: (min, message = `Mínimo ${min}`) => add((n) => (n >= min ? null : message)),
    max: (max, message = `Máximo ${max}`) => add((n) => (n <= max ? null : message)),
  };
}

function booleanSchema(rules: Rule<boolean>[]): Schema<boolean, boolean> & { isTrue: (message: string) => ReturnType<typeof booleanSchema> } {
  return {
    parse: (input) => run(input, rules),
    isTrue: (message) => booleanSchema([...rules, (v) => (v ? null : message)]),
  };
}

function enumSchema<const T extends readonly string[]>(values: T, message = "Selecciona una opción"): Schema<string, T[number]> {
  return {
    parse: (input) => ((values as readonly string[]).includes(input) ? { ok: true, value: input as T[number] } : { ok: false, error: message }),
  };
}

// ─────────────────────────────── Objeto ───────────────────────────────

type AnySchema = Schema<never, unknown>;
export type Shape = Record<string, AnySchema>;
export type InputOf<S> = S extends { parse: (input: infer In) => unknown } ? In : never;
export type OutputOf<S> = S extends { parse: (input: never) => ParseResult<infer Out> } ? Out : never;
export type Input<Sh extends Shape> = { [K in keyof Sh]: InputOf<Sh[K]> };
export type Output<Sh extends Shape> = { [K in keyof Sh]: OutputOf<Sh[K]> };
export type Errors<Sh extends Shape> = Partial<Record<keyof Sh, string>>;

/** Regla entre campos: recibe todos los valores de entrada y devuelve errores por campo. */
export type Refinement<Sh extends Shape> = (values: Input<Sh>) => Errors<Sh>;

export type ObjectSchema<Sh extends Shape> = {
  shape: Sh;
  refine: (refinement: Refinement<Sh>) => ObjectSchema<Sh>;
  validateField: (name: keyof Sh, values: Input<Sh>) => string | null;
  validate: (values: Input<Sh>, only?: readonly (keyof Sh)[]) => { ok: true; value: Output<Sh> } | { ok: false; errors: Errors<Sh> };
};

function objectSchema<Sh extends Shape>(shape: Sh, refinements: Refinement<Sh>[] = []): ObjectSchema<Sh> {
  const validateField = (name: keyof Sh, values: Input<Sh>): string | null => {
    const field = shape[name] as unknown as Schema<unknown, unknown>;
    const result = field.parse(values[name]);
    if (!result.ok) return result.error;
    for (const refine of refinements) {
      const error = refine(values)[name];
      if (error) return error;
    }
    return null;
  };
  return {
    shape,
    refine: (refinement) => objectSchema(shape, [...refinements, refinement]),
    validateField,
    validate: (values, only) => {
      const names = only ?? (Object.keys(shape) as (keyof Sh)[]);
      const errors: Errors<Sh> = {};
      for (const name of names) {
        const error = validateField(name, values);
        if (error) errors[name] = error;
      }
      if (Object.keys(errors).length > 0) return { ok: false, errors };
      const value = {} as Output<Sh>;
      for (const name of Object.keys(shape) as (keyof Sh)[]) {
        const result = (shape[name] as unknown as Schema<unknown, unknown>).parse(values[name]);
        value[name] = (result.ok ? result.value : values[name]) as Output<Sh>[typeof name];
      }
      return { ok: true, value };
    },
  };
}

export const s = {
  string: () => stringSchema([]),
  number: () => numberSchema([]),
  boolean: () => booleanSchema([]),
  enum: enumSchema,
  object: objectSchema,
};
