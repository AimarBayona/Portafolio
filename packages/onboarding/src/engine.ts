import type { Tour, TourStep } from "./schema";

/**
 * Estado del motor:
 *  idle ──start──▶ running ──next (último)──▶ idle (tour en `completed`)
 *                     └──skip──▶ idle (sin marcar completado)
 * `dismissed` indica que el visitante cerró la invitación: no se vuelve a ofrecer sola.
 */
export type OnboardingState = {
  active: { tourId: string; step: number } | null;
  completed: string[];
  dismissed: boolean;
};

export type OnboardingProgress = Pick<OnboardingState, "completed" | "dismissed">;

/** Persistencia inyectable: localStorage en el navegador, memoria en las pruebas. */
export type ProgressStorage = { load: () => unknown; save: (progress: OnboardingProgress) => void };

export type EngineContext = { viewportWidth: number };

export type OnboardingEngine = {
  getState: () => OnboardingState;
  subscribe: (listener: () => void) => () => void;
  tours: readonly Tour[];
  /** Paso visible del recorrido activo (ya filtrado por condiciones). */
  currentStep: () => { tour: Tour; step: TourStep; index: number; total: number } | null;
  start: (tourId: string) => boolean;
  next: () => void;
  prev: () => void;
  skip: () => void;
  dismiss: () => void;
  reset: () => void;
};

export const PROGRESS_VERSION = 1;

function readProgress(raw: unknown, tours: readonly Tour[]): OnboardingProgress {
  const ids = new Set(tours.map((t) => t.id));
  if (typeof raw !== "object" || raw === null || (raw as { v?: unknown }).v !== PROGRESS_VERSION) return { completed: [], dismissed: false };
  const r = raw as { completed?: unknown; dismissed?: unknown };
  const completed = Array.isArray(r.completed) ? r.completed.filter((x): x is string => typeof x === "string" && ids.has(x)) : [];
  return { completed: [...new Set(completed)], dismissed: r.dismissed === true };
}

export function serializeProgress(progress: OnboardingProgress) {
  return { v: PROGRESS_VERSION, ...progress };
}

/** Pasos aplicables al contexto actual (p. ej. los de escritorio se omiten en móvil). */
export function visibleSteps(tour: Tour, ctx: EngineContext): TourStep[] {
  return tour.steps.filter((s) => s.minWidth === undefined || ctx.viewportWidth >= s.minWidth);
}

export function createOnboardingEngine(tours: readonly Tour[], storage: ProgressStorage, context: () => EngineContext): OnboardingEngine {
  let state: OnboardingState = { active: null, ...readProgress(safe(storage.load), tours) };
  const listeners = new Set<() => void>();

  const set = (next: OnboardingState) => {
    const progressChanged = next.dismissed !== state.dismissed || next.completed.length !== state.completed.length;
    state = next;
    if (progressChanged) {
      try {
        storage.save({ completed: state.completed, dismissed: state.dismissed });
      } catch {
        /* sin almacenamiento: el progreso vale para esta sesión */
      }
    }
    listeners.forEach((l) => l());
  };

  const activeTour = () => (state.active ? tours.find((t) => t.id === state.active?.tourId) ?? null : null);

  const currentStep: OnboardingEngine["currentStep"] = () => {
    const tour = activeTour();
    if (!tour || !state.active) return null;
    const steps = visibleSteps(tour, context());
    const step = steps[state.active.step];
    return step ? { tour, step, index: state.active.step, total: steps.length } : null;
  };

  return {
    tours,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentStep,
    start(tourId) {
      const tour = tours.find((t) => t.id === tourId);
      if (!tour || visibleSteps(tour, context()).length === 0) return false;
      set({ ...state, active: { tourId, step: 0 }, dismissed: true });
      return true;
    },
    next() {
      const cur = currentStep();
      if (!cur || !state.active) return;
      if (cur.index + 1 >= cur.total) {
        const completed = state.completed.includes(cur.tour.id) ? state.completed : [...state.completed, cur.tour.id];
        set({ ...state, active: null, completed });
      } else set({ ...state, active: { ...state.active, step: cur.index + 1 } });
    },
    prev() {
      if (!state.active || state.active.step === 0) return;
      set({ ...state, active: { ...state.active, step: state.active.step - 1 } });
    },
    skip() {
      if (state.active) set({ ...state, active: null });
    },
    dismiss() {
      set({ ...state, active: null, dismissed: true });
    },
    reset() {
      set({ active: null, completed: [], dismissed: false });
    },
  };
}

function safe(fn: () => unknown): unknown {
  try {
    return fn();
  } catch {
    return null;
  }
}
