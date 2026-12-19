import { coerceCustomizations, type Customizations } from "./customize";
import type { Tour } from "./schema";

/**
 * Apariencia del recorrido. Las plantillas no son paletas: cada una fija una estrategia de
 * presentación distinta (dónde se ancla la tarjeta, si hay overlay, cómo se resalta el
 * elemento, cómo se muestra el progreso y cómo entra el contenido). Todo lo demás es ajustable
 * encima de la plantilla y se guarda como diferencia por plantilla.
 */
export const TEMPLATE_IDS = ["minimal", "glass", "spotlight", "terminal", "floating", "immersive"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type TourAppearance = {
  /** target: junto al elemento · corner: esquina fija · dock: panel inferior · center: centrado. */
  anchor: "target" | "corner" | "dock" | "center";
  placement: "auto" | "top" | "bottom" | "left" | "right";
  corner: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  width: number;
  layout: "stacked" | "split" | "compact";
  surface: "surface" | "tinted" | "inverse";
  /** Color de acento: vacío hereda la marca del laboratorio. */
  accent: string;
  font: "inherit" | "sans" | "serif" | "mono";
  textSize: "sm" | "md" | "lg";
  radius: number;
  border: "none" | "subtle" | "strong" | "accent";
  shadow: "none" | "soft" | "deep";
  opacity: number;
  blur: number;
  animation: "none" | "fade" | "slide" | "scale" | "type";
  duration: number;
  icons: "on" | "off";
  progress: "dots" | "bar" | "fraction" | "steps" | "none";
  buttons: "solid" | "outline" | "ghost" | "pill" | "command";
  overlay: "none" | "dim" | "blur";
  overlayOpacity: number;
  highlight: "none" | "ring" | "pulse" | "spotlight";
};

export type AppearanceKey = keyof TourAppearance;

type Choice = { value: string; label: string };
export type AppearanceControl =
  | { key: AppearanceKey; label: string; group: ControlGroup; type: "select"; options: readonly Choice[] }
  | { key: AppearanceKey; label: string; group: ControlGroup; type: "range"; min: number; max: number; step: number; unit: string }
  | { key: AppearanceKey; label: string; group: ControlGroup; type: "color" };

export type ControlGroup = "position" | "color" | "shape" | "motion" | "chrome" | "overlay";

export const CONTROL_GROUPS: readonly { id: ControlGroup; label: string }[] = [
  { id: "position", label: "Posición y tamaño" },
  { id: "color", label: "Color y tipografía" },
  { id: "shape", label: "Bordes, sombras y transparencia" },
  { id: "motion", label: "Animación y transiciones" },
  { id: "chrome", label: "Iconos, progreso y botones" },
  { id: "overlay", label: "Overlay y resaltado" },
];

const c = (value: string, label: string): Choice => ({ value, label });

/** Única fuente de verdad de los controles: valida lo guardado y genera el editor. */
export const APPEARANCE_CONTROLS: readonly AppearanceControl[] = [
  { key: "anchor", label: "Anclaje de la tarjeta", group: "position", type: "select", options: [c("target", "Junto al elemento"), c("corner", "Esquina fija"), c("dock", "Panel inferior"), c("center", "Centrado")] },
  { key: "placement", label: "Lado preferido", group: "position", type: "select", options: [c("auto", "Automático"), c("top", "Arriba"), c("bottom", "Abajo"), c("left", "Izquierda"), c("right", "Derecha")] },
  { key: "corner", label: "Esquina", group: "position", type: "select", options: [c("bottom-right", "Inferior derecha"), c("bottom-left", "Inferior izquierda"), c("top-right", "Superior derecha"), c("top-left", "Superior izquierda")] },
  { key: "width", label: "Ancho", group: "position", type: "range", min: 260, max: 640, step: 10, unit: "px" },
  { key: "layout", label: "Distribución del paso", group: "position", type: "select", options: [c("stacked", "Apilada"), c("split", "Índice + contenido"), c("compact", "Compacta")] },
  { key: "surface", label: "Superficie", group: "color", type: "select", options: [c("surface", "Superficie"), c("tinted", "Teñida con el acento"), c("inverse", "Invertida")] },
  { key: "accent", label: "Color de acento", group: "color", type: "color" },
  { key: "font", label: "Tipografía", group: "color", type: "select", options: [c("inherit", "La del laboratorio"), c("sans", "Sans"), c("serif", "Serif"), c("mono", "Monoespaciada")] },
  { key: "textSize", label: "Tamaño del texto", group: "color", type: "select", options: [c("sm", "Pequeño"), c("md", "Normal"), c("lg", "Grande")] },
  { key: "radius", label: "Radio de los bordes", group: "shape", type: "range", min: 0, max: 28, step: 1, unit: "px" },
  { key: "border", label: "Borde", group: "shape", type: "select", options: [c("none", "Sin borde"), c("subtle", "Sutil"), c("strong", "Marcado"), c("accent", "Color de acento")] },
  { key: "shadow", label: "Sombra", group: "shape", type: "select", options: [c("none", "Sin sombra"), c("soft", "Suave"), c("deep", "Profunda")] },
  { key: "opacity", label: "Opacidad de la tarjeta", group: "shape", type: "range", min: 60, max: 100, step: 1, unit: "%" },
  { key: "blur", label: "Desenfoque del fondo de la tarjeta", group: "shape", type: "range", min: 0, max: 24, step: 1, unit: "px" },
  { key: "animation", label: "Entrada de cada paso", group: "motion", type: "select", options: [c("none", "Sin animación"), c("fade", "Fundido"), c("slide", "Desplazamiento"), c("scale", "Escala"), c("type", "Texto mecanografiado")] },
  { key: "duration", label: "Duración", group: "motion", type: "range", min: 0, max: 600, step: 20, unit: "ms" },
  { key: "icons", label: "Iconos", group: "chrome", type: "select", options: [c("on", "Visibles"), c("off", "Ocultos")] },
  { key: "progress", label: "Indicador de progreso", group: "chrome", type: "select", options: [c("dots", "Puntos"), c("bar", "Barra"), c("fraction", "Fracción"), c("steps", "Pasos numerados"), c("none", "Ninguno")] },
  { key: "buttons", label: "Estilo de botones", group: "chrome", type: "select", options: [c("solid", "Sólidos"), c("outline", "Contorno"), c("ghost", "Discretos"), c("pill", "Píldora"), c("command", "Comandos")] },
  { key: "overlay", label: "Overlay", group: "overlay", type: "select", options: [c("none", "Sin overlay"), c("dim", "Oscurecer"), c("blur", "Oscurecer y desenfocar")] },
  { key: "overlayOpacity", label: "Intensidad del overlay", group: "overlay", type: "range", min: 0, max: 80, step: 5, unit: "%" },
  { key: "highlight", label: "Resaltado del elemento", group: "overlay", type: "select", options: [c("none", "Ninguno"), c("ring", "Contorno"), c("pulse", "Contorno con pulso"), c("spotlight", "Foco (recorte del overlay)")] },
];

export const TEMPLATES: Record<TemplateId, { label: string; summary: string; appearance: TourAppearance }> = {
  minimal: {
    label: "Minimal",
    summary: "Tooltip compacto junto al elemento, sin overlay: la página sigue a la vista y se puede usar.",
    appearance: { anchor: "target", placement: "auto", corner: "bottom-right", width: 300, layout: "compact", surface: "surface", accent: "", font: "inherit", textSize: "sm", radius: 8, border: "subtle", shadow: "soft", opacity: 100, blur: 0, animation: "fade", duration: 160, icons: "off", progress: "dots", buttons: "ghost", overlay: "none", overlayOpacity: 0, highlight: "ring" },
  },
  glass: {
    label: "Glass",
    summary: "Tarjeta translúcida y desenfocada junto al elemento, con un velo ligero detrás.",
    appearance: { anchor: "target", placement: "auto", corner: "bottom-right", width: 360, layout: "stacked", surface: "surface", accent: "", font: "inherit", textSize: "md", radius: 18, border: "subtle", shadow: "deep", opacity: 74, blur: 16, animation: "scale", duration: 220, icons: "on", progress: "bar", buttons: "pill", overlay: "dim", overlayOpacity: 15, highlight: "ring" },
  },
  spotlight: {
    label: "Spotlight",
    summary: "Oscurece la página y recorta un foco sobre el elemento explicado; la tarjeta lo acompaña.",
    appearance: { anchor: "target", placement: "auto", corner: "bottom-right", width: 380, layout: "stacked", surface: "surface", accent: "", font: "inherit", textSize: "md", radius: 12, border: "accent", shadow: "deep", opacity: 100, blur: 0, animation: "slide", duration: 240, icons: "on", progress: "steps", buttons: "solid", overlay: "dim", overlayOpacity: 55, highlight: "spotlight" },
  },
  terminal: {
    label: "Terminal",
    summary: "Consola acoplada abajo: texto monoespaciado que se escribe solo y acciones como comandos.",
    appearance: { anchor: "dock", placement: "auto", corner: "bottom-right", width: 640, layout: "split", surface: "inverse", accent: "#4ade80", font: "mono", textSize: "sm", radius: 6, border: "strong", shadow: "deep", opacity: 97, blur: 0, animation: "type", duration: 360, icons: "off", progress: "fraction", buttons: "command", overlay: "none", overlayOpacity: 0, highlight: "pulse" },
  },
  floating: {
    label: "Floating",
    summary: "Tarjeta fija en una esquina que no tapa el contenido; el elemento se señala con un pulso.",
    appearance: { anchor: "corner", placement: "auto", corner: "bottom-right", width: 340, layout: "stacked", surface: "tinted", accent: "", font: "inherit", textSize: "md", radius: 14, border: "subtle", shadow: "deep", opacity: 100, blur: 0, animation: "slide", duration: 200, icons: "on", progress: "bar", buttons: "outline", overlay: "none", overlayOpacity: 0, highlight: "pulse" },
  },
  immersive: {
    label: "Immersive",
    summary: "Panel amplio centrado sobre un fondo desenfocado, con índice de pasos a la izquierda: modo presentación.",
    appearance: { anchor: "center", placement: "auto", corner: "bottom-right", width: 640, layout: "split", surface: "surface", accent: "", font: "inherit", textSize: "lg", radius: 20, border: "none", shadow: "deep", opacity: 100, blur: 0, animation: "scale", duration: 300, icons: "on", progress: "steps", buttons: "solid", overlay: "blur", overlayOpacity: 60, highlight: "ring" },
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function isAppearanceValue(key: AppearanceKey, value: unknown): boolean {
  const control = APPEARANCE_CONTROLS.find((x) => x.key === key);
  if (!control) return false;
  switch (control.type) {
    case "select":
      return typeof value === "string" && control.options.some((o) => o.value === value);
    case "range":
      return typeof value === "number" && Number.isFinite(value) && value >= control.min && value <= control.max;
    case "color":
      return value === "" || (typeof value === "string" && HEX.test(value));
  }
}

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && (TEMPLATE_IDS as readonly string[]).includes(value);
}

/** Diferencias válidas respecto a la plantilla (las iguales se descartan). */
export function coerceOverrides(raw: unknown, template: TemplateId): Partial<TourAppearance> {
  const out: Partial<TourAppearance> = {};
  if (typeof raw !== "object" || raw === null) return out;
  const base = TEMPLATES[template].appearance;
  for (const control of APPEARANCE_CONTROLS) {
    const v = (raw as Record<string, unknown>)[control.key];
    if (v !== undefined && isAppearanceValue(control.key, v) && v !== base[control.key]) (out as Record<string, unknown>)[control.key] = v;
  }
  return out;
}

export function resolveAppearance(template: TemplateId, overrides?: Partial<TourAppearance>): TourAppearance {
  return { ...TEMPLATES[template].appearance, ...coerceOverrides(overrides ?? {}, template) };
}

/* ------------------------------------------------------------------------- */
/* Preferencias de onboarding de un laboratorio (persistencia versionada)     */
/* ------------------------------------------------------------------------- */

export const LAB_ONBOARDING_VERSION = 1;

export type LabOnboardingPrefs = {
  template: TemplateId;
  /** Ajustes por plantilla: cambiar de plantilla y volver conserva lo personalizado. */
  overrides: Partial<Record<TemplateId, Partial<TourAppearance>>>;
  tours: Customizations;
  /** Ofrecer el recorrido inicial en la primera visita. */
  autoStart: boolean;
  /** Botón de recorrido contextual en áreas y demos. */
  contextual: boolean;
};

export const labPrefsKey = (labId: string) => `portfolio-onboarding-prefs:${labId}`;
export const labProgressKey = (labId: string) => `portfolio-onboarding:${labId}`;

export function defaultLabPrefs(template: TemplateId = "spotlight"): LabOnboardingPrefs {
  return { template, overrides: {}, tours: {}, autoStart: true, contextual: true };
}

export function serializeLabPrefs(prefs: LabOnboardingPrefs) {
  return { v: LAB_ONBOARDING_VERSION, ...prefs };
}

/** Lectura tolerante: cada bloque inválido vuelve a su valor por defecto sin arrastrar al resto. */
export function coerceLabPrefs(raw: unknown, tours: readonly Tour[], fallback: LabOnboardingPrefs = defaultLabPrefs()): LabOnboardingPrefs {
  if (typeof raw !== "object" || raw === null || (raw as { v?: unknown }).v !== LAB_ONBOARDING_VERSION) return fallback;
  const r = raw as Record<string, unknown>;
  const overrides: LabOnboardingPrefs["overrides"] = {};
  if (typeof r["overrides"] === "object" && r["overrides"] !== null) {
    for (const id of TEMPLATE_IDS) {
      const o = coerceOverrides((r["overrides"] as Record<string, unknown>)[id], id);
      if (Object.keys(o).length) overrides[id] = o;
    }
  }
  return {
    template: isTemplateId(r["template"]) ? r["template"] : fallback.template,
    overrides,
    tours: coerceCustomizations(r["tours"], tours),
    autoStart: typeof r["autoStart"] === "boolean" ? r["autoStart"] : fallback.autoStart,
    contextual: typeof r["contextual"] === "boolean" ? r["contextual"] : fallback.contextual,
  };
}
