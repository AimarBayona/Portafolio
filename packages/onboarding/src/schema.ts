/**
 * Esquema de un recorrido guiado. Declarativo: el contenido no ejecuta código, sólo describe
 * a qué ruta ir, qué elemento señalar y qué explicar. Cada adaptador (React en el host) lo
 * presenta con su propia interfaz.
 */
export type Audience = "recruiter" | "developer";

export type TourStep = {
  id: string;
  /** Ruta del host donde vive el paso (`/`, `/projects`…). Puede incluir `#ancla`. */
  route: string;
  /** Selector CSS del elemento señalado. Si no existe en la página, el paso se muestra centrado. */
  target?: string;
  title: string;
  body: string;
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
  steps: TourStep[];
};

const ID = /^[a-z0-9-]{1,40}$/;
const ROUTE = /^\/[a-z0-9\-/]*(#[a-z0-9-]{1,40})?$/;
/** Selectores simples (id, clase, atributo): suficientes y sin riesgo de inyección en el DOM. */
const SELECTOR = /^[#.[\]a-zA-Z0-9_="'\- >:()]{1,120}$/;

/** Errores del recorrido (vacío = válido). Se ejecuta en las pruebas sobre todo el contenido. */
export function tourErrors(tour: Tour): string[] {
  const e: string[] = [];
  if (!ID.test(tour.id)) e.push(`id inválido: ${tour.id}`);
  if (!tour.title.trim() || !tour.description.trim()) e.push(`${tour.id}: título o descripción vacíos`);
  if (!Number.isInteger(tour.minutes) || tour.minutes < 1 || tour.minutes > 30) e.push(`${tour.id}: duración fuera de rango`);
  if (tour.steps.length === 0 || tour.steps.length > 12) e.push(`${tour.id}: entre 1 y 12 pasos`);
  const ids = new Set<string>();
  for (const s of tour.steps) {
    if (!ID.test(s.id)) e.push(`${tour.id}: paso con id inválido ${s.id}`);
    if (ids.has(s.id)) e.push(`${tour.id}: paso repetido ${s.id}`);
    ids.add(s.id);
    if (!ROUTE.test(s.route)) e.push(`${tour.id}/${s.id}: ruta inválida ${s.route}`);
    if (s.target !== undefined && !SELECTOR.test(s.target)) e.push(`${tour.id}/${s.id}: selector no admitido ${s.target}`);
    if (!s.title.trim() || !s.body.trim()) e.push(`${tour.id}/${s.id}: título o texto vacíos`);
    if (s.body.length > 400) e.push(`${tour.id}/${s.id}: texto demasiado largo`);
  }
  return e;
}
