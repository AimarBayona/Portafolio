/**
 * Esquema de un recorrido guiado. Declarativo: el contenido no ejecuta código, sólo describe
 * a qué ruta ir, qué elemento señalar y qué explicar. Cada adaptador (el host Next.js, los
 * laboratorios) lo presenta con el renderizador compartido o con su propia interfaz.
 */
export type Audience = "recruiter" | "developer" | "lab";

/** Lado preferido de la tarjeta respecto al elemento señalado (`auto`: el que tenga sitio). */
export const PLACEMENTS = ["auto", "top", "bottom", "left", "right", "center"] as const;
export type Placement = (typeof PLACEMENTS)[number];

export type TourStep = {
  id: string;
  /**
   * Ruta donde vive el paso. En el host, una ruta (`/`, `/projects#ancla`); en un
   * laboratorio, su ruta interna (`""` es el inicio, `performance/bench` una demo).
   */
  route: string;
  /** Selector CSS del elemento señalado. Si no existe en la página, el paso se muestra centrado. */
  target?: string;
  title: string;
  body: string;
  /** Qué probar en este paso («Pulsa…», «Escribe…»): se muestra destacado. */
  hint?: string;
  placement?: Placement;
  /** Sólo se muestra si el viewport tiene al menos este ancho (p. ej. pasos de escritorio). */
  minWidth?: number;
};

export type Tour = {
  id: string;
  audience: Audience;
  title: string;
  description: string;
  /** Duración orientativa en minutos. */
  minutes: number;
  /** Ruta (o prefijo) donde el recorrido se ofrece como contextual (p. ej. un área). */
  context?: string;
  steps: TourStep[];
};

export const MAX_STEPS = 12;
export const MAX_TITLE = 80;
export const MAX_BODY = 400;
export const MAX_HINT = 160;

const ID = /^[a-z0-9-]{1,40}$/;
/** Rutas del host Next.js. */
export const HOST_ROUTE = /^\/[a-z0-9\-/]*(#[a-z0-9-]{1,40})?$/;
/** Rutas internas de un laboratorio (hash router): vacía = inicio. */
export const LAB_ROUTE = /^(?:[a-z0-9-]{1,40}(?:\/[a-z0-9-]{1,40}){0,3})?$/;
/** Selectores simples (id, clase, atributo): suficientes y sin riesgo de inyección en el DOM. */
const SELECTOR = /^[#.[\]a-zA-Z0-9_="'\- >:()]{1,120}$/;

export type TourValidationOptions = { route?: RegExp };

/** Errores del recorrido (vacío = válido). Se ejecuta en las pruebas sobre todo el contenido. */
export function tourErrors(tour: Tour, options: TourValidationOptions = {}): string[] {
  const route = options.route ?? HOST_ROUTE;
  const e: string[] = [];
  if (!ID.test(tour.id)) e.push(`id inválido: ${tour.id}`);
  if (!tour.title.trim() || !tour.description.trim()) e.push(`${tour.id}: título o descripción vacíos`);
  if (!Number.isInteger(tour.minutes) || tour.minutes < 1 || tour.minutes > 30) e.push(`${tour.id}: duración fuera de rango`);
  if (tour.steps.length === 0 || tour.steps.length > MAX_STEPS) e.push(`${tour.id}: entre 1 y ${MAX_STEPS} pasos`);
  if (tour.context !== undefined && !route.test(tour.context)) e.push(`${tour.id}: contexto inválido ${tour.context}`);
  const ids = new Set<string>();
  for (const s of tour.steps) {
    if (!ID.test(s.id)) e.push(`${tour.id}: paso con id inválido ${s.id}`);
    if (ids.has(s.id)) e.push(`${tour.id}: paso repetido ${s.id}`);
    ids.add(s.id);
    if (!route.test(s.route)) e.push(`${tour.id}/${s.id}: ruta inválida ${s.route}`);
    if (s.target !== undefined && !SELECTOR.test(s.target)) e.push(`${tour.id}/${s.id}: selector no admitido ${s.target}`);
    if (!s.title.trim() || !s.body.trim()) e.push(`${tour.id}/${s.id}: título o texto vacíos`);
    if (s.title.length > MAX_TITLE) e.push(`${tour.id}/${s.id}: título demasiado largo`);
    if (s.body.length > MAX_BODY) e.push(`${tour.id}/${s.id}: texto demasiado largo`);
    if (s.hint !== undefined && (!s.hint.trim() || s.hint.length > MAX_HINT)) e.push(`${tour.id}/${s.id}: indicación vacía o demasiado larga`);
    if (s.placement !== undefined && !PLACEMENTS.includes(s.placement)) e.push(`${tour.id}/${s.id}: posición no admitida ${s.placement}`);
  }
  return e;
}
