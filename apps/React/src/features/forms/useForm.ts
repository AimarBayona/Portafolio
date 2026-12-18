import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import type { Errors, Input, ObjectSchema, Shape } from "./schema";

export type ValidationMode = "change" | "blur" | "submit";
export type AsyncStatus = "idle" | "validating" | "valid" | "invalid";
type AsyncValidator<V> = (value: V, signal: AbortSignal) => Promise<string | null>;

type Options<Sh extends Shape> = {
  schema: ObjectSchema<Sh>;
  initialValues: Input<Sh>;
  mode: ValidationMode;
  asyncValidators?: { [K in keyof Sh]?: AsyncValidator<Input<Sh>[K]> };
  asyncDebounceMs?: number;
};

/**
 * Estado de formulario genérico sobre el esquema tipado:
 * valores, errores, touched, dirty (derivado), validación síncrona según `mode` y
 * validación asíncrona por campo con debounce y cancelación (AbortController).
 */
export function useForm<Sh extends Shape>({ schema, initialValues, mode, asyncValidators, asyncDebounceMs = 400 }: Options<Sh>) {
  type K = keyof Sh & string;
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors<Sh>>({});
  const [touched, setTouched] = useState<Partial<Record<K, boolean>>>({});
  const [asyncStatus, setAsyncStatus] = useState<Partial<Record<K, AsyncStatus>>>({});
  const pending = useRef(new Map<K, { timer: ReturnType<typeof setTimeout>; controller: AbortController }>());

  useEffect(() => {
    const map = pending.current;
    return () => map.forEach((p) => (clearTimeout(p.timer), p.controller.abort()));
  }, []);

  // dirty se deriva: nunca se almacena (no puede desincronizarse de values).
  const dirty = (Object.keys(values) as K[]).filter((k) => values[k] !== initialValues[k]);

  const fieldId = (name: K) => `${formId}-${name}`;

  const setFieldError = (name: K, error: string | null) =>
    setErrors((prev) => {
      if ((prev[name] ?? null) === error) return prev;
      const next = { ...prev };
      if (error) next[name] = error;
      else delete next[name];
      return next;
    });

  /**
   * Lanza la validación remota de un campo (con debounce al escribir, inmediata al avanzar).
   * Resuelve con el error, null si es válido o "cancelled" si una edición posterior la abortó.
   */
  const runAsync = (name: K, value: Input<Sh>[K], delayMs = asyncDebounceMs): Promise<string | null | "cancelled"> => {
    const validator = asyncValidators?.[name];
    if (!validator) return Promise.resolve(null);
    const previous = pending.current.get(name);
    if (previous) {
      clearTimeout(previous.timer);
      previous.controller.abort();
    }
    const controller = new AbortController();
    setAsyncStatus((s) => ({ ...s, [name]: "validating" }));
    return new Promise((resolve) => {
      controller.signal.addEventListener("abort", () => resolve("cancelled"), { once: true });
      const timer = setTimeout(() => {
        validator(value, controller.signal).then(
          (error) => {
            if (controller.signal.aborted) return;
            pending.current.delete(name);
            setAsyncStatus((s) => ({ ...s, [name]: error ? "invalid" : "valid" }));
            if (error) setFieldError(name, error);
            resolve(error);
          },
          () => resolve("cancelled"), // abortado o fallo de red: no se da por válido
        );
      }, delayMs);
      pending.current.set(name, { timer, controller });
    });
  };

  const cancelAsync = (name: K) => {
    const p = pending.current.get(name);
    if (p) {
      clearTimeout(p.timer);
      p.controller.abort();
      pending.current.delete(name);
    }
    setAsyncStatus((s) => (s[name] ? { ...s, [name]: "idle" } : s));
  };

  const validateOne = (name: K, nextValues: Input<Sh>) => {
    const error = schema.validateField(name, nextValues);
    setFieldError(name, error);
    if (error) cancelAsync(name);
    else void runAsync(name, nextValues[name]);
    return error;
  };

  const setValue = <F extends K>(name: F, value: Input<Sh>[F], resets?: Partial<Input<Sh>>) => {
    const next = { ...values, ...resets, [name]: value };
    setValues(next);
    // Tras el primer blur (touched), el campo se revalida al escribir aunque el modo sea "blur".
    if (mode === "change" || (mode === "blur" && touched[name])) validateOne(name, next);
    else cancelAsync(name);
    return next;
  };

  const onBlur = (name: K) => {
    setTouched((t) => (t[name] ? t : { ...t, [name]: true }));
    if (mode !== "submit") validateOne(name, values);
  };

  /**
   * Valida un subconjunto (un paso). Resuelve con los nombres con error en orden de declaración.
   * Los errores síncronos bloquean sin esperar a la red; si no hay, se espera a las validaciones
   * remotas pendientes (sin debounce), de modo que un solo clic basta para avanzar.
   */
  const validateFields = async (names: readonly K[]): Promise<K[]> => {
    const result = schema.validate(values, names);
    const failing = result.ok ? [] : names.filter((n) => result.errors[n]);
    setTouched((t) => ({ ...t, ...Object.fromEntries(names.map((n) => [n, true])) }));
    setErrors((prev) => {
      const next = { ...prev };
      // Se conservan los errores remotos vigentes (estado "invalid"): el esquema no los conoce.
      for (const n of names) if (asyncStatus[n] !== "invalid") delete next[n];
      return result.ok ? next : { ...next, ...result.errors };
    });
    if (failing.length > 0) return failing;
    // "valid" e "invalid" sólo se mantienen mientras el valor no cambia (setValue los devuelve a
    // validating/idle): son resultados vigentes y no hace falta repetir la petición.
    const remote = names.filter((n) => asyncValidators?.[n] && asyncStatus[n] !== "valid" && asyncStatus[n] !== "invalid");
    const outcomes = await Promise.all(remote.map((n) => runAsync(n, values[n], 0)));
    const blocked = new Set(remote.filter((_, i) => outcomes[i] !== null));
    return names.filter((n) => asyncStatus[n] === "invalid" || blocked.has(n));
  };

  const focusField = useCallback((name: string) => document.getElementById(`${formId}-${name}`)?.focus(), [formId]);

  const reset = () => {
    pending.current.forEach((p) => (clearTimeout(p.timer), p.controller.abort()));
    pending.current.clear();
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setAsyncStatus({});
  };

  /** Props accesibles para un control: id, aria-invalid y aria-describedby (pista + error). */
  const field = (name: K, hint?: boolean) => {
    const error = errors[name];
    const describedBy = [hint ? `${fieldId(name)}-hint` : "", error ? `${fieldId(name)}-error` : ""].filter(Boolean).join(" ");
    return {
      id: fieldId(name),
      name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
      onBlur: () => onBlur(name),
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setValue(name, (e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value) as Input<Sh>[K]),
    };
  };

  return { values, errors, touched, dirty, asyncStatus, setValue, validateFields, focusField, fieldId, field, reset };
}
