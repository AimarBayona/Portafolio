import { ref, watch, type Ref } from "vue";

export type LocalStorageHandle<T> = {
  value: Ref<T>;
  /** Momento de la última escritura real en localStorage (null: nada escrito todavía). */
  savedAt: Ref<Date | null>;
  /** Hay un cambio esperando el debounce. */
  pending: Ref<boolean>;
  clear: () => void;
};

/**
 * Ref sincronizado con localStorage (deep watch con debounce). Tolera almacenamiento
 * no disponible y valores corruptos (vuelve al valor por defecto).
 * `savedAt` sólo cambia cuando la escritura se completa, no al editar.
 */
export function useLocalStorage<T>(key: string, initial: T, { debounceMs = 300 } = {}): LocalStorageHandle<T> {
  const read = (): T => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : structuredClone(initial);
    } catch {
      return structuredClone(initial);
    }
  };

  const value = ref(read()) as Ref<T>;
  const savedAt = ref<Date | null>(null);
  const pending = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // clear() reasigna el valor inicial: ese cambio no debe volver a guardarse como borrador.
  let skipNext = false;

  watch(
    value,
    (next) => {
      clearTimeout(timer);
      if (skipNext) {
        skipNext = false;
        pending.value = false;
        return;
      }
      pending.value = true;
      timer = setTimeout(() => {
        pending.value = false;
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
          savedAt.value = new Date();
        } catch {
          /* cuota o modo privado: se mantiene sólo en memoria */
        }
      }, debounceMs);
    },
    { deep: true },
  );

  const clear = () => {
    clearTimeout(timer);
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* noop */
    }
    skipNext = true;
    pending.value = false;
    savedAt.value = null;
    value.value = structuredClone(initial);
  };

  return { value, savedAt, pending, clear };
}
