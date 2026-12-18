/**
 * Experience Engine: estado del Workspace (computadora virtual) y preferencias por aplicación.
 *
 * Tres niveles, de menor a mayor precedencia:
 *  1. Global: modo, paleta y apariencia del Configuration Center (`settings.ts`, `theme.ts`).
 *  2. Aplicación: sobrescrituras parciales por microfrontend (`apps`). Un campo ausente hereda
 *     el global; nunca hay dos fuentes compitiendo por el mismo valor.
 *  3. Sesión de exploración: pestañas, distribución, dispositivo y zoom (`workspace`).
 *
 * Funciones puras y sin dependencias: las usa el host para leer/escribir localStorage, importar
 * JSON y compartir por URL. Nada sensible: sólo identificadores de app, secciones y preferencias.
 */
import { fromBase64Url, toBase64Url } from "./base64url";
import { FRAME_IDS, isPortfolioFrameId, toOrigin, type PortfolioFrameId } from "./frames";
import { FRAME_APPEARANCE_KEYS, isSettingValue, type FrameAppearance } from "./settings";
import { isThemeMode, PRESET_PALETTES, type PresetPalette, type ThemeMode, type ThemePalette } from "./theme";

export const EXPERIENCE_VERSION = 1 as const;
export const EXPERIENCE_STORAGE_KEY = "portfolio-experience";
/** Parámetro de URL para compartir una configuración de exploración (`/workspace?xp=`). */
export const EXPERIENCE_URL_PARAM = "xp";

export const WORKSPACE_LAYOUTS = ["single", "split", "grid", "pip"] as const;
export type WorkspaceLayout = (typeof WORKSPACE_LAYOUTS)[number];
/** Paneles visibles por distribución. `pip`: principal + flotante. */
export const LAYOUT_SLOTS: Record<WorkspaceLayout, number> = { single: 1, split: 2, grid: 4, pip: 2 };

/** Viewports simulados. `desktop` ocupa el ancho del panel; el resto son anchos CSS fijos. */
export const WORKSPACE_DEVICES = {
  desktop: { label: "Escritorio", width: null },
  tablet: { label: "Tablet", width: 820 },
  mobile: { label: "Móvil", width: 390 },
} as const;
export type WorkspaceDevice = keyof typeof WORKSPACE_DEVICES;
const DEVICE_IDS = Object.keys(WORKSPACE_DEVICES) as WorkspaceDevice[];

export const ZOOM_LEVELS = [50, 67, 75, 90, 100, 110, 125] as const;
export type ZoomLevel = (typeof ZOOM_LEVELS)[number];

export const MAX_TABS = 8;
export const MAX_HISTORY = 20;
export const MAX_PROFILES = 5;
// Sección o ruta profunda (`area/demo`): mismo formato que FRAME_PATH del protocolo.
const SECTION = /^[a-z0-9-]{1,40}(?:\/[a-z0-9-]{1,40}){0,3}$/;
const TAB_ID = /^t[0-9]{1,9}$/;
const PROFILE_NAME_MAX = 40;

/** Pestaña del navegador virtual: una app y su historial de secciones (atrás/adelante). */
export type WorkspaceTab = { id: string; app: PortfolioFrameId; history: string[]; index: number };

export type WorkspaceState = {
  layout: WorkspaceLayout;
  device: WorkspaceDevice;
  zoom: ZoomLevel;
  tabs: WorkspaceTab[];
  /** Pestaña mostrada en cada panel visible (longitud = LAYOUT_SLOTS[layout]). */
  panes: (string | null)[];
  /** Panel con el foco (recibe las apps abiertas desde el lanzador). */
  focus: number;
  /** Contador para generar ids de pestaña estables. */
  seq: number;
};

/** Sobrescrituras de una aplicación: todo opcional, lo ausente hereda el nivel global. */
export type AppOverride = {
  theme?: ThemeMode;
  palette?: PresetPalette;
  appearance?: Partial<FrameAppearance>;
};

export type ExperienceProfile = { name: string; apps: Partial<Record<PortfolioFrameId, AppOverride>> };

export type ExperiencePreferences = {
  v: typeof EXPERIENCE_VERSION;
  apps: Partial<Record<PortfolioFrameId, AppOverride>>;
  workspace: WorkspaceState;
  profiles: ExperienceProfile[];
};

export function defaultWorkspace(): WorkspaceState {
  return { layout: "single", device: "desktop", zoom: 100, tabs: [], panes: [null], focus: 0, seq: 0 };
}

export function defaultExperience(): ExperiencePreferences {
  return { v: EXPERIENCE_VERSION, apps: {}, workspace: defaultWorkspace(), profiles: [] };
}

/* ------------------------------------------------------------------------- */
/* Validación                                                                 */
/* ------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isLayout = (v: unknown): v is WorkspaceLayout => typeof v === "string" && (WORKSPACE_LAYOUTS as readonly string[]).includes(v);
const isDevice = (v: unknown): v is WorkspaceDevice => typeof v === "string" && (DEVICE_IDS as string[]).includes(v);
const isZoom = (v: unknown): v is ZoomLevel => typeof v === "number" && (ZOOM_LEVELS as readonly number[]).includes(v);
const isPreset = (v: unknown): v is PresetPalette => typeof v === "string" && (PRESET_PALETTES as readonly string[]).includes(v);

/** Errores de una sobrescritura (vacío = válida). Claves desconocidas son error, no se ignoran. */
export function appOverrideErrors(value: unknown, path = "override"): string[] {
  if (!isRecord(value)) return [`${path} no es un objeto.`];
  const errors: string[] = [];
  for (const [key, v] of Object.entries(value)) {
    if (key === "theme") {
      if (!isThemeMode(v)) errors.push(`${path}.theme debe ser light o dark.`);
    } else if (key === "palette") {
      if (!isPreset(v)) errors.push(`${path}.palette no es una paleta predefinida.`);
    } else if (key === "appearance") {
      if (!isRecord(v)) {
        errors.push(`${path}.appearance no es un objeto.`);
        continue;
      }
      for (const [k, av] of Object.entries(v)) {
        const known = (FRAME_APPEARANCE_KEYS as readonly string[]).includes(k);
        if (!known) errors.push(`${path}.appearance.${k} no es un campo de apariencia.`);
        else if (!isSettingValue(k as (typeof FRAME_APPEARANCE_KEYS)[number], av)) errors.push(`${path}.appearance.${k}: valor no admitido ${JSON.stringify(av)}.`);
      }
    } else errors.push(`${path}.${key} es un campo desconocido.`);
  }
  return errors;
}

function appsErrors(value: unknown, path: string): string[] {
  if (!isRecord(value)) return [`${path} no es un objeto.`];
  return Object.entries(value).flatMap(([id, o]) => (isPortfolioFrameId(id) ? appOverrideErrors(o, `${path}.${id}`) : [`${path}.${id} no es una aplicación del ecosistema.`]));
}

function tabErrors(value: unknown, path: string): string[] {
  if (!isRecord(value)) return [`${path} no es un objeto.`];
  const e: string[] = [];
  if (typeof value["id"] !== "string" || !TAB_ID.test(value["id"])) e.push(`${path}.id inválido.`);
  if (!isPortfolioFrameId(value["app"])) e.push(`${path}.app no es una aplicación del ecosistema.`);
  const h = value["history"];
  if (!Array.isArray(h) || h.length > MAX_HISTORY || !h.every((s) => typeof s === "string" && SECTION.test(s))) e.push(`${path}.history inválido.`);
  const i = value["index"];
  const len = Array.isArray(h) ? h.length : 0;
  if (typeof i !== "number" || !Number.isInteger(i) || i < -1 || i >= Math.max(len, 1) || (len === 0 && i !== -1) || (len > 0 && i < 0)) e.push(`${path}.index fuera de rango.`);
  return e;
}

function workspaceErrors(value: unknown): string[] {
  if (!isRecord(value)) return ["workspace no es un objeto."];
  const e: string[] = [];
  if (!isLayout(value["layout"])) e.push(`workspace.layout debe ser ${WORKSPACE_LAYOUTS.join(", ")}.`);
  if (!isDevice(value["device"])) e.push(`workspace.device debe ser ${DEVICE_IDS.join(", ")}.`);
  if (!isZoom(value["zoom"])) e.push(`workspace.zoom debe ser ${ZOOM_LEVELS.join(", ")}.`);
  const tabs = value["tabs"];
  if (!Array.isArray(tabs) || tabs.length > MAX_TABS) e.push(`workspace.tabs debe ser una lista de hasta ${MAX_TABS}.`);
  else tabs.forEach((t, n) => e.push(...tabErrors(t, `workspace.tabs[${n}]`)));
  const ids = Array.isArray(tabs) ? tabs.map((t) => (isRecord(t) ? t["id"] : null)) : [];
  if (new Set(ids).size !== ids.length) e.push("workspace.tabs tiene ids repetidos.");
  const panes = value["panes"];
  const slots = isLayout(value["layout"]) ? LAYOUT_SLOTS[value["layout"]] : 0;
  if (!Array.isArray(panes) || panes.length !== slots || !panes.every((p) => p === null || ids.includes(p))) e.push("workspace.panes no corresponde a la distribución o a las pestañas.");
  const focus = value["focus"];
  if (typeof focus !== "number" || !Number.isInteger(focus) || focus < 0 || focus >= Math.max(slots, 1)) e.push("workspace.focus fuera de rango.");
  const seq = value["seq"];
  if (typeof seq !== "number" || !Number.isSafeInteger(seq) || seq < 0) e.push("workspace.seq inválido.");
  return e;
}

function profilesErrors(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > MAX_PROFILES) return [`profiles debe ser una lista de hasta ${MAX_PROFILES}.`];
  return value.flatMap((p, n) => {
    if (!isRecord(p)) return [`profiles[${n}] no es un objeto.`];
    const name = p["name"];
    const e = typeof name === "string" && name.trim().length > 0 && name.length <= PROFILE_NAME_MAX ? [] : [`profiles[${n}].name inválido.`];
    return [...e, ...appsErrors(p["apps"], `profiles[${n}].apps`)];
  });
}

export type ExperienceValidation = { ok: true; value: ExperiencePreferences } | { ok: false; errors: string[] };

/** Validación estricta (importación y enlaces): cualquier campo desconocido invalida el documento. */
export function validateExperience(value: unknown): ExperienceValidation {
  if (!isRecord(value)) return { ok: false, errors: ["El documento no es un objeto JSON."] };
  const errors: string[] = [];
  if (value["v"] !== EXPERIENCE_VERSION) errors.push(`Versión no admitida: se esperaba v=${EXPERIENCE_VERSION}.`);
  for (const key of Object.keys(value)) if (!["v", "apps", "workspace", "profiles"].includes(key)) errors.push(`Campo desconocido: ${key}.`);
  errors.push(...appsErrors(value["apps"] ?? {}, "apps"));
  errors.push(...workspaceErrors(value["workspace"] ?? defaultWorkspace()));
  errors.push(...profilesErrors(value["profiles"] ?? []));
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: structuredCloneJson({
      v: EXPERIENCE_VERSION,
      apps: (value["apps"] ?? {}) as ExperiencePreferences["apps"],
      workspace: (value["workspace"] ?? defaultWorkspace()) as WorkspaceState,
      profiles: (value["profiles"] ?? []) as ExperienceProfile[],
    }),
  };
}

/**
 * Lectura tolerante (localStorage): por bloques. Un bloque corrupto vuelve a su valor por
 * defecto sin arrastrar a los demás. Nunca lanza.
 */
export function coerceExperience(value: unknown): ExperiencePreferences {
  const out = defaultExperience();
  if (!isRecord(value) || value["v"] !== EXPERIENCE_VERSION) return out;
  if (appsErrors(value["apps"], "apps").length === 0) out.apps = structuredCloneJson(value["apps"] as ExperiencePreferences["apps"]);
  if (workspaceErrors(value["workspace"]).length === 0) out.workspace = structuredCloneJson(value["workspace"] as WorkspaceState);
  if (profilesErrors(value["profiles"]).length === 0) out.profiles = structuredCloneJson(value["profiles"] as ExperienceProfile[]);
  return out;
}

function structuredCloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/* ------------------------------------------------------------------------- */
/* Resolución de preferencias: global + aplicación                            */
/* ------------------------------------------------------------------------- */

export type EffectiveAppearance = { theme: ThemeMode; palette: ThemePalette; appearance: FrameAppearance; overridden: string[] };

/** Valores efectivos para una app: cada campo sobrescrito gana; el resto hereda el global. */
export function resolveAppPreferences(global: { theme: ThemeMode; palette: ThemePalette; appearance: FrameAppearance }, override: AppOverride | undefined): EffectiveAppearance {
  const overridden: string[] = [];
  if (override?.theme) overridden.push("theme");
  if (override?.palette) overridden.push("palette");
  const appearance = { ...global.appearance };
  for (const key of FRAME_APPEARANCE_KEYS) {
    const v = override?.appearance?.[key];
    if (v !== undefined) {
      (appearance as Record<string, string>)[key] = v;
      overridden.push(key);
    }
  }
  return { theme: override?.theme ?? global.theme, palette: override?.palette ?? global.palette, appearance, overridden };
}

/** Quita campos vacíos para que «heredar» no deje rastros (`{}` = sin sobrescritura). */
export function normalizeOverride(override: AppOverride): AppOverride | undefined {
  const appearance = Object.fromEntries(Object.entries(override.appearance ?? {}).filter(([, v]) => v !== undefined));
  const out: AppOverride = {
    ...(override.theme ? { theme: override.theme } : {}),
    ...(override.palette ? { palette: override.palette } : {}),
    ...(Object.keys(appearance).length ? { appearance } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}

/* ------------------------------------------------------------------------- */
/* Operaciones del Workspace (puras: devuelven un estado nuevo)               */
/* ------------------------------------------------------------------------- */

/** Abre una app en el panel con foco. Con MAX_TABS alcanzado, reutiliza la pestaña oculta más antigua. */
export function openApp(ws: WorkspaceState, app: PortfolioFrameId, section?: string, pane = ws.focus): WorkspaceState {
  const target = Math.min(Math.max(pane, 0), ws.panes.length - 1);
  let tabs = ws.tabs;
  if (tabs.length >= MAX_TABS) {
    const hidden = tabs.find((t) => !ws.panes.includes(t.id));
    if (!hidden) return ws;
    tabs = tabs.filter((t) => t !== hidden);
  }
  const history = section && SECTION.test(section) ? [section] : [];
  const tab: WorkspaceTab = { id: `t${ws.seq + 1}`, app, history, index: history.length - 1 };
  const panes = ws.panes.map((p, i) => (i === target ? tab.id : p));
  return { ...ws, tabs: [...tabs, tab], panes, focus: target, seq: ws.seq + 1 };
}

export function closeTab(ws: WorkspaceState, tabId: string): WorkspaceState {
  const tabs = ws.tabs.filter((t) => t.id !== tabId);
  const hidden = tabs.filter((t) => !ws.panes.includes(t.id));
  // El panel que mostraba la pestaña pasa a la oculta más reciente, si la hay.
  const panes = ws.panes.map((p) => (p === tabId ? (hidden.pop()?.id ?? null) : p));
  return { ...ws, tabs, panes };
}

/** Muestra una pestaña en un panel. Si ya estaba visible en otro, los paneles se intercambian. */
export function showTab(ws: WorkspaceState, tabId: string, pane = ws.focus): WorkspaceState {
  if (!ws.tabs.some((t) => t.id === tabId) || pane < 0 || pane >= ws.panes.length) return ws;
  const current = ws.panes[pane] ?? null;
  const panes = ws.panes.map((p, i) => (i === pane ? tabId : p === tabId ? current : p));
  return { ...ws, panes, focus: pane };
}

/** Cambia la distribución conservando las pestañas visibles y rellenando con las ocultas. */
export function setLayout(ws: WorkspaceState, layout: WorkspaceLayout): WorkspaceState {
  const slots = LAYOUT_SLOTS[layout];
  const visible = ws.panes.filter((p): p is string => p !== null);
  const hidden = ws.tabs.map((t) => t.id).filter((id) => !visible.includes(id));
  const order = [...visible, ...hidden];
  const panes = Array.from({ length: slots }, (_, i) => order[i] ?? null);
  return { ...ws, layout, panes, focus: Math.min(ws.focus, slots - 1) };
}

/** Registra una sección visitada: descarta el «adelante» como hace un navegador. */
export function pushSection(ws: WorkspaceState, tabId: string, section: string): WorkspaceState {
  if (!SECTION.test(section)) return ws;
  return mapTab(ws, tabId, (t) => {
    if (t.history[t.index] === section) return t;
    const history = [...t.history.slice(0, t.index + 1), section].slice(-MAX_HISTORY);
    return { ...t, history, index: history.length - 1 };
  });
}

/** Mueve el cursor del historial (-1 atrás, +1 adelante). Devuelve la sección destino. */
export function stepHistory(ws: WorkspaceState, tabId: string, delta: -1 | 1): { ws: WorkspaceState; section: string | null } {
  const tab = ws.tabs.find((t) => t.id === tabId);
  if (!tab) return { ws, section: null };
  const index = tab.index + delta;
  if (index < 0 || index >= tab.history.length) return { ws, section: null };
  return { ws: mapTab(ws, tabId, (t) => ({ ...t, index })), section: tab.history[index] ?? null };
}

function mapTab(ws: WorkspaceState, tabId: string, fn: (t: WorkspaceTab) => WorkspaceTab): WorkspaceState {
  return { ...ws, tabs: ws.tabs.map((t) => (t.id === tabId ? fn(t) : t)) };
}

/* ------------------------------------------------------------------------- */
/* Barra de direcciones                                                       */
/* ------------------------------------------------------------------------- */

export type AddressResult =
  | { kind: "app"; app: PortfolioFrameId; section?: string }
  | { kind: "external"; url: string }
  | { kind: "invalid"; reason: string };

/**
 * Interpreta lo escrito en la barra de direcciones. Sólo se incrustan los orígenes de los
 * cuatro microfrontends (los únicos que autorizan a este host): cualquier otra URL https se
 * ofrece para abrir fuera, nunca se intenta saltar su X-Frame-Options/CSP.
 */
export function parseAddress(input: string, frameUrls: Record<PortfolioFrameId, string>): AddressResult {
  const text = input.trim();
  if (!text) return { kind: "invalid", reason: "Escribe una dirección o el nombre de una aplicación." };
  const [name, hash] = text.toLowerCase().split("#");
  if (isPortfolioFrameId(name)) return { kind: "app", app: name, ...(hash && SECTION.test(hash) ? { section: hash } : {}) };
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return { kind: "invalid", reason: "La dirección no es una URL válida." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { kind: "invalid", reason: "Sólo se admiten direcciones http(s)." };
  const app = FRAME_IDS.find((id) => toOrigin(frameUrls[id]) === url.origin);
  if (app) {
    const section = url.hash.slice(1);
    return { kind: "app", app, ...(SECTION.test(section) ? { section } : {}) };
  }
  return { kind: "external", url: url.href };
}

/* ------------------------------------------------------------------------- */
/* Exportación y enlace compartible                                           */
/* ------------------------------------------------------------------------- */

export function exportExperience(prefs: ExperiencePreferences): string {
  return JSON.stringify(prefs, null, 2);
}

/** Lo que viaja en `?xp=`: preferencias por app y distribución. Nunca perfiles (son personales). */
export function encodeExperience(prefs: ExperiencePreferences): string {
  const ws = prefs.workspace;
  return toBase64Url(JSON.stringify({ apps: prefs.apps, workspace: { ...ws, tabs: ws.tabs.map((t) => ({ ...t, history: t.history.slice(t.index, t.index + 1), index: t.history.length ? 0 : -1 })) } }));
}

export function decodeExperience(value: string): ExperiencePreferences | null {
  if (!value || value.length > 3000 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(value));
    if (!isRecord(parsed)) return null;
    const result = validateExperience({ v: EXPERIENCE_VERSION, apps: parsed["apps"], workspace: parsed["workspace"], profiles: [] });
    return result.ok ? result.value : null;
  } catch {
    return null;
  }
}
