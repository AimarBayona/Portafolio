import {
  coerceLabPrefs,
  createOnboardingEngine,
  defaultLabPrefs,
  labPrefsKey,
  labProgressKey,
  serializeLabPrefs,
  serializeProgress,
  type LabOnboardingPrefs,
  type OnboardingEngine,
} from "@portfolio/onboarding";
import { useSyncExternalStore } from "react";
import { LAB_TOURS } from "../tours";

/**
 * Estado del onboarding de React: preferencias (plantilla, ajustes, pasos personalizados) y
 * progreso. Ambos viven en el almacenamiento del origen de React con claves propias del
 * laboratorio: no afectan al host ni a los demás laboratorios.
 */
export const LAB_ID = "react";
export const DEFAULT_PREFS: LabOnboardingPrefs = defaultLabPrefs("spotlight");

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sin almacenamiento (modo privado estricto): vale para esta sesión */
  }
}

let prefs: LabOnboardingPrefs = coerceLabPrefs(read(labPrefsKey(LAB_ID)), LAB_TOURS, DEFAULT_PREFS);
const prefListeners = new Set<() => void>();

export const engine: OnboardingEngine = createOnboardingEngine(
  LAB_TOURS,
  { load: () => read(labProgressKey(LAB_ID)), save: (p) => write(labProgressKey(LAB_ID), serializeProgress(p)) },
  () => ({ viewportWidth: typeof window === "undefined" ? 1280 : window.innerWidth }),
  { customize: () => prefs.tours },
);

export function getPrefs() {
  return prefs;
}

export function setPrefs(next: LabOnboardingPrefs) {
  prefs = coerceLabPrefs(serializeLabPrefs(next), LAB_TOURS, DEFAULT_PREFS);
  write(labPrefsKey(LAB_ID), serializeLabPrefs(prefs));
  prefListeners.forEach((l) => l());
  // Los pasos activos o su orden pueden haber cambiado: el recorrido en curso se ajusta.
  engine.refresh();
}

export function updatePrefs(patch: Partial<LabOnboardingPrefs>) {
  setPrefs({ ...prefs, ...patch });
}

const subscribePrefs = (l: () => void) => {
  prefListeners.add(l);
  return () => prefListeners.delete(l);
};

export function useOnboardingPrefs() {
  return useSyncExternalStore(subscribePrefs, getPrefs, getPrefs);
}

export function useOnboardingState() {
  return useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
}
