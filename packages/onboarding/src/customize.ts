import { MAX_BODY, MAX_HINT, MAX_TITLE, type Tour, type TourStep } from "./schema";

/**
 * Personalización de un recorrido hecha en el editor: orden de los pasos, pasos
 * desactivados y textos propios. Se guarda como diferencia sobre el contenido original,
 * de modo que una actualización del contenido no se pierde y «restaurar» es borrar.
 */
export type StepOverride = { title?: string; body?: string; hint?: string; enabled?: boolean };
export type TourCustomization = { title?: string; description?: string; order?: string[]; steps?: Record<string, StepOverride> };
export type Customizations = Record<string, TourCustomization>;

export type EditableStep = TourStep & { enabled: boolean; edited: boolean; original: TourStep };

/** Todos los pasos en el orden personalizado, con su estado (lo que muestra el editor). */
export function editableSteps(tour: Tour, custom?: TourCustomization): EditableStep[] {
  const byId = new Map(tour.steps.map((s) => [s.id, s]));
  const order = [...(custom?.order ?? []).filter((id) => byId.has(id)), ...tour.steps.map((s) => s.id).filter((id) => !custom?.order?.includes(id))];
  return [...new Set(order)].map((id) => {
    const original = byId.get(id)!;
    const o = custom?.steps?.[id] ?? {};
    const edited = o.title !== undefined || o.body !== undefined || o.hint !== undefined;
    return {
      ...original,
      title: o.title ?? original.title,
      body: o.body ?? original.body,
      ...(o.hint !== undefined || original.hint !== undefined ? { hint: o.hint ?? original.hint } : {}),
      enabled: o.enabled !== false,
      edited,
      original,
    };
  });
}

/** El recorrido tal como lo verá el visitante: pasos activos, en orden y con sus textos. */
export function customizeTour(tour: Tour, custom?: TourCustomization): Tour {
  if (!custom) return tour;
  return {
    ...tour,
    title: custom.title ?? tour.title,
    description: custom.description ?? tour.description,
    steps: editableSteps(tour, custom)
      .filter((s) => s.enabled)
      .map(({ enabled: _e, edited: _d, original: _o, ...step }) => step),
  };
}

const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() && value.length <= max ? value : undefined);

/**
 * Lectura tolerante (localStorage): descarta recorridos y pasos que ya no existen y textos
 * fuera de rango. Nunca lanza.
 */
export function coerceCustomizations(raw: unknown, tours: readonly Tour[]): Customizations {
  const out: Customizations = {};
  if (typeof raw !== "object" || raw === null) return out;
  for (const tour of tours) {
    const c = (raw as Record<string, unknown>)[tour.id];
    if (typeof c !== "object" || c === null) continue;
    const r = c as Record<string, unknown>;
    const ids = new Set(tour.steps.map((s) => s.id));
    const next: TourCustomization = {};
    const title = text(r["title"], MAX_TITLE);
    const description = text(r["description"], 200);
    if (title) next.title = title;
    if (description) next.description = description;
    if (Array.isArray(r["order"])) {
      const order = [...new Set(r["order"].filter((id): id is string => typeof id === "string" && ids.has(id)))];
      if (order.length) next.order = order;
    }
    if (typeof r["steps"] === "object" && r["steps"] !== null) {
      const steps: Record<string, StepOverride> = {};
      for (const [id, value] of Object.entries(r["steps"] as Record<string, unknown>)) {
        if (!ids.has(id) || typeof value !== "object" || value === null) continue;
        const v = value as Record<string, unknown>;
        const o: StepOverride = {};
        const t = text(v["title"], MAX_TITLE);
        const b = text(v["body"], MAX_BODY);
        const h = text(v["hint"], MAX_HINT);
        if (t) o.title = t;
        if (b) o.body = b;
        if (h) o.hint = h;
        if (v["enabled"] === false) o.enabled = false;
        if (Object.keys(o).length) steps[id] = o;
      }
      if (Object.keys(steps).length) next.steps = steps;
    }
    if (Object.keys(next).length) out[tour.id] = next;
  }
  return out;
}

/** Actualiza un paso; los valores iguales al original se eliminan (no quedan diferencias vacías). */
export function setStepOverride(tour: Tour, custom: TourCustomization | undefined, stepId: string, patch: StepOverride): TourCustomization {
  const original = tour.steps.find((s) => s.id === stepId);
  if (!original) return custom ?? {};
  const merged: StepOverride = { ...custom?.steps?.[stepId], ...patch };
  const clean: StepOverride = {};
  if (merged.title !== undefined && merged.title !== original.title && merged.title.trim()) clean.title = merged.title.slice(0, MAX_TITLE);
  if (merged.body !== undefined && merged.body !== original.body && merged.body.trim()) clean.body = merged.body.slice(0, MAX_BODY);
  if (merged.hint !== undefined && merged.hint !== original.hint && merged.hint.trim()) clean.hint = merged.hint.slice(0, MAX_HINT);
  if (merged.enabled === false) clean.enabled = false;
  const steps = { ...custom?.steps };
  if (Object.keys(clean).length) steps[stepId] = clean;
  else delete steps[stepId];
  const next: TourCustomization = { ...custom, steps };
  if (!Object.keys(steps).length) delete next.steps;
  return next;
}

/** Mueve un paso una posición (`-1` arriba, `1` abajo). */
export function moveStep(tour: Tour, custom: TourCustomization | undefined, stepId: string, delta: -1 | 1): TourCustomization {
  const order = editableSteps(tour, custom).map((s) => s.id);
  const i = order.indexOf(stepId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= order.length) return custom ?? {};
  [order[i], order[j]] = [order[j]!, order[i]!];
  const isOriginal = order.every((id, k) => tour.steps[k]?.id === id);
  const next: TourCustomization = { ...custom, order };
  if (isOriginal) delete next.order;
  return next;
}
