import { customizeTour, type Customizations } from "./customize";
import type { Tour, TourStep } from "./schema";

/**
 * Estado del motor:
 *  idle ──start──▶ running ──next (último)──▶ idle (tour en `completed`)
 *                     ├──pause──▶ idle (tour en `paused` con su paso: se puede reanudar)
 *                     └──skip──▶ idle (abandonado: ni completado ni pausado)
 * `dismissed` indica que el visitante ya vio o rechazó la invitación: no se vuelve a ofrecer sola.
 */
export type OnboardingState = {
  active: { tourId: string; step: number } | null;
  completed: string[];
  dismissed: boolean;
  /** Recorridos interrumpidos y el paso en el que se quedaron. */
  paused: Record<string, number>;
};

export type OnboardingProgress = Pick<OnboardingState, "completed" | "dismissed"> & Partial<Pick<OnboardingState, "paused">>;

/** Persistencia inyectable: localStorage en el navegador, memoria en las pruebas. */
export type ProgressStorage = { load: () => unknown; save: (progress: OnboardingProgress) => void };

export type EngineContext = { viewportWidth: number };

export type EngineOptions = {
  /** Personalización vigente (editor): orden, pasos desactivados y textos. */
  customize?: () => Customizations;
};

export type CurrentStep = { tour: Tour; step: TourStep; index: number; total: number };

export type OnboardingEngine = {
  getState: () => OnboardingState;
  subscribe: (listener: () => void) => () => void;
  tours: readonly Tour[];
  /** Recorrido tal como se mostrará (personalización y condiciones aplicadas). */
  tour: (tourId: string) => Tour | null;
  /** Paso visible del recorrido activo (ya filtrado por condiciones). */
  currentStep: () => CurrentStep | null;
  start: (tourId: string) => boolean;
  /** Continúa un recorrido pausado donde se quedó (o lo empieza si no lo estaba). */
  resume: (tourId: string) => boolean;
  /** Empieza de cero aunque estuviera pausado o completado. */
  restart: (tourId: string) => boolean;
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  pause: () => void;
  skip: () => void;
  dismiss: () => void;
  reset: () => void;
  /** La personalización cambió: recalcula y notifica (el paso activo se ajusta al nuevo total). */
  refresh: () => void;
};

/** v2 añade `paused`. Se sigue leyendo v1 (el host lo guardó así). */
export const PROGRESS_VERSION = 2;

function readProgress(raw: unknown, tours: readonly Tour[]): OnboardingProgress & { paused: Record<string, number> } {
  const ids = new Set(tours.map((t) => t.id));
  const empty = { completed: [], dismissed: false, paused: {} };
  if (typeof raw !== "object" || raw === null) return empty;
  const v = (raw as { v?: unknown }).v;
  if (v !== 1 && v !== PROGRESS_VERSION) return empty;
  const r = raw as { completed?: unknown; dismissed?: unknown; paused?: unknown };
  const completed = Array.isArray(r.completed) ? r.completed.filter((x): x is string => typeof x === "string" && ids.has(x)) : [];
  const paused: Record<string, number> = {};
  if (typeof r.paused === "object" && r.paused !== null) {
    for (const [id, step] of Object.entries(r.paused as Record<string, unknown>)) {
      if (ids.has(id) && Number.isInteger(step) && (step as number) >= 0 && (step as number) < 50) paused[id] = step as number;
    }
  }
  return { completed: [...new Set(completed)], dismissed: r.dismissed === true, paused };
}

export function serializeProgress(progress: OnboardingProgress) {
  return { v: PROGRESS_VERSION, completed: progress.completed, dismissed: progress.dismissed, paused: progress.paused ?? {} };
}

/** Pasos aplicables al contexto actual (p. ej. los de escritorio se omiten en móvil). */
export function visibleSteps(tour: Tour, ctx: EngineContext): TourStep[] {
  return tour.steps.filter((s) => s.minWidth === undefined || ctx.viewportWidth >= s.minWidth);
}

export function createOnboardingEngine(tours: readonly Tour[], storage: ProgressStorage, context: () => EngineContext, options: EngineOptions = {}): OnboardingEngine {
  let state: OnboardingState = { active: null, ...readProgress(safe(storage.load), tours) };
  const listeners = new Set<() => void>();

  const save = () => {
    // El recorrido en curso se guarda como pausado: tras recargar se ofrece «Continuar».
    const paused = { ...state.paused, ...(state.active ? { [state.active.tourId]: state.active.step } : {}) };
    try {
      storage.save({ completed: state.completed, dismissed: state.dismissed, paused });
    } catch {
      /* sin almacenamiento: el progreso vale para esta sesión */
    }
  };

  const set = (next: OnboardingState) => {
    state = next;
    save();
    listeners.forEach((l) => l());
  };

  const tourOf = (tourId: string) => {
    const base = tours.find((t) => t.id === tourId);
    if (!base) return null;
    return customizeTour(base, options.customize?.()[tourId]);
  };
  const stepsOf = (tourId: string) => {
    const tour = tourOf(tourId);
    return tour ? visibleSteps(tour, context()) : [];
  };

  const currentStep: OnboardingEngine["currentStep"] = () => {
    if (!state.active) return null;
    const tour = tourOf(state.active.tourId);
    if (!tour) return null;
    const steps = visibleSteps(tour, context());
    const step = steps[state.active.step];
    return step ? { tour, step, index: state.active.step, total: steps.length } : null;
  };

  const without = (record: Record<string, number>, key: string) => Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

  const begin = (tourId: string, step: number) => {
    const total = stepsOf(tourId).length;
    if (total === 0) return false;
    // Iniciar otro recorrido no pierde el actual: queda pausado.
    const paused = state.active && state.active.tourId !== tourId ? { ...state.paused, [state.active.tourId]: state.active.step } : state.paused;
    set({ ...state, active: { tourId, step: Math.min(Math.max(0, step), total - 1) }, dismissed: true, paused: without(paused, tourId) });
    return true;
  };

  return {
    tours,
    tour: tourOf,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentStep,
    start: (tourId) => begin(tourId, 0),
    restart: (tourId) => begin(tourId, 0),
    resume: (tourId) => begin(tourId, state.paused[tourId] ?? 0),
    next() {
      const cur = currentStep();
      if (!cur || !state.active) return;
      if (cur.index + 1 >= cur.total) {
        const completed = state.completed.includes(cur.tour.id) ? state.completed : [...state.completed, cur.tour.id];
        set({ ...state, active: null, completed, paused: without(state.paused, cur.tour.id) });
      } else set({ ...state, active: { ...state.active, step: cur.index + 1 } });
    },
    prev() {
      if (!state.active || state.active.step === 0) return;
      set({ ...state, active: { ...state.active, step: state.active.step - 1 } });
    },
    goTo(index) {
      const cur = currentStep();
      if (!cur || !state.active || index < 0 || index >= cur.total) return;
      set({ ...state, active: { ...state.active, step: index } });
    },
    pause() {
      if (!state.active) return;
      set({ ...state, active: null, paused: { ...state.paused, [state.active.tourId]: state.active.step } });
    },
    skip() {
      if (state.active) set({ ...state, active: null, paused: without(state.paused, state.active.tourId) });
    },
    dismiss() {
      set({ ...state, active: null, dismissed: true });
    },
    reset() {
      set({ active: null, completed: [], dismissed: false, paused: {} });
    },
    refresh() {
      if (state.active) {
        const total = stepsOf(state.active.tourId).length;
        if (total === 0) {
          set({ ...state, active: null });
          return;
        }
        if (state.active.step >= total) {
          set({ ...state, active: { ...state.active, step: total - 1 } });
          return;
        }
      }
      listeners.forEach((l) => l());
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
