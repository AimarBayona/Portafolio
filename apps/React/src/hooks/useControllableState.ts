import { useCallback, useEffect, useState } from "react";

type Options<T> = {
  /** Valor controlado. Si se define, el componente no gestiona su propio estado. */
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
};

/**
 * Permite que un componente funcione como controlado o no controlado con la misma API
 * (patrón de los inputs nativos). Avisa en desarrollo si cambia de modo en caliente.
 */
export function useControllableState<T>({ value, defaultValue, onChange }: Options<T>) {
  const [internal, setInternal] = useState(defaultValue);
  const isControlled = value !== undefined;
  const [initialMode] = useState(isControlled);

  useEffect(() => {
    if (import.meta.env.DEV && initialMode !== isControlled) {
      console.warn("useControllableState: el componente cambió entre modo controlado y no controlado.");
    }
  }, [initialMode, isControlled]);

  const current = isControlled ? value : internal;

  const setValue = useCallback(
    (next: T) => {
      if (!isControlled) setInternal(next);
      if (next !== current) onChange?.(next);
    },
    [isControlled, current, onChange],
  );

  return [current, setValue] as const;
}
