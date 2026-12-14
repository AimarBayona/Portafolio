import type { Ref, RefCallback } from "react";

/**
 * Combina varios refs (objeto o callback) en un callback ref. Usa la limpieza de callback
 * refs de React 19: el callback devuelto retorna una función que desasigna cada ref.
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === "function") {
        const cleanup = ref(node);
        return typeof cleanup === "function" ? cleanup : () => ref(null);
      }
      if (ref) {
        ref.current = node;
        return () => {
          ref.current = null;
        };
      }
      return () => {};
    });
    return () => cleanups.forEach((c) => c());
  };
}
