import { ref, watch, type Ref } from "vue";

/**
 * Ref sincronizado con localStorage (deep watch con debounce). Tolera almacenamiento
 * no disponible y valores corruptos (vuelve al valor por defecto).
 */
export function useLocalStorage<T>(key: string, initial: T, { debounceMs = 300 } = {}): { value: Ref<T>; clear: () => void } {
  const read = (): T => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : structuredClone(initial);
    } catch {
      return structuredClone(initial);
    }
  };

  const value = ref(read()) as Ref<T>;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(
    value,
    (next) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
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
    value.value = structuredClone(initial);
  };

  return { value, clear };
}
