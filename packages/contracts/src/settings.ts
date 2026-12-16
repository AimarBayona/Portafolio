/**
 * Configuración del visitante (Configuration Center).
 *
 * Modelo plano y declarativo: cada campo es una enumeración cerrada con su valor por
 * defecto y el atributo `data-*` que lo proyecta en `<html>`. El mismo esquema lo usan:
 *  - el script sin destello del host (aplica los atributos antes del primer pintado),
 *  - el proveedor React del host (lectura, escritura, sincronización entre pestañas),
 *  - la importación/exportación JSON y el enlace compartible (validación estricta),
 *  - el contrato THEME (subconjunto `FrameAppearance` que se propaga a los microfrontends).
 *
 * Independiente del contenido profesional y del modo/paleta, que siguen en sus claves y en
 * el contrato THEME de siempre (`theme.ts`). Nada sensible: sólo preferencias visuales.
 */

export const SETTINGS_VERSION = 1 as const;
export const SETTINGS_STORAGE_KEY = "portfolio-settings";
/** Parámetro de URL para compartir una configuración (`?cfg=`). */
export const SETTINGS_URL_PARAM = "cfg";

/**
 * Seis estrategias cerradas, dos añadidas (terminal, split) y `custom`: el visitante compone
 * la suya con `nav`, `header`, `home` y `width` (sólo tienen efecto con layout = custom,
 * salvo `width`, que aplica a todas).
 */
export const LAYOUT_IDS = ["editorial", "workspace", "bento", "minimal", "corporate", "immersive", "terminal", "split", "custom"] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

/**
 * Esquema: valores admitidos, valor por defecto y grupo de la interfaz. El atributo en
 * `<html>` es `data-<clave>` salvo que se indique `attr`.
 */
export const SETTINGS_SCHEMA = {
  // Composición
  layout: { group: "composition", values: LAYOUT_IDS, default: "editorial" },
  sidebar: { group: "composition", values: ["fixed", "collapsed"], default: "fixed" },
  aux: { group: "composition", values: ["on", "off"], default: "on" },
  projects: { group: "composition", values: ["auto", "list", "grid"], default: "auto" },
  experience: { group: "composition", values: ["auto", "timeline", "compact"], default: "auto" },
  width: { group: "composition", values: ["contained", "wide"], default: "contained" },
  // Composición personalizada (layout = custom)
  nav: { group: "composition", values: ["top", "sidebar", "index", "floating"], default: "top" },
  header: { group: "composition", values: ["solid", "capsule", "institutional"], default: "solid" },
  home: { group: "composition", values: ["sections", "bento", "minimal", "corporate", "immersive"], default: "sections" },
  // Apariencia (además de modo y paleta, que viven en el contrato THEME)
  font: { group: "appearance", values: ["geist", "serif", "system", "mono"], default: "geist" },
  density: { group: "appearance", values: ["compact", "comfortable", "spacious"], default: "comfortable" },
  radius: { group: "appearance", values: ["square", "soft", "round"], default: "soft" },
  shadow: { group: "appearance", values: ["flat", "soft", "deep"], default: "soft" },
  motion: { group: "appearance", values: ["off", "fast", "normal", "slow"], default: "normal" },
  effects: { group: "appearance", values: ["none", "subtle", "full"], default: "subtle" },
  /** Fondo ambiental detrás de todo el contenido: nunca cambia la estructura ni el contraste del texto. */
  ambient: { group: "appearance", values: ["none", "gradient", "bubbles", "aurora"], default: "none" },
  /** Detalles: texto del titular en degradado o halo de color al pasar sobre tarjetas. */
  accent: { group: "appearance", values: ["none", "gradient", "glow"], default: "none" },
  // Accesibilidad
  reduceMotion: { group: "accessibility", values: ["system", "always"], default: "system", attr: "reduce-motion" },
  contrast: { group: "accessibility", values: ["standard", "high"], default: "standard" },
  textScale: { group: "accessibility", values: ["90", "100", "112", "125"], default: "100", attr: "text-scale" },
  focus: { group: "accessibility", values: ["standard", "enhanced"], default: "standard" },
  // Experiencia
  transitions: { group: "experience", values: ["on", "off"], default: "on" },
  diagrams: { group: "experience", values: ["animated", "static"], default: "animated" },
  inspect: { group: "experience", values: ["off", "on"], default: "off" },
  reading: { group: "experience", values: ["off", "on"], default: "off" },
} as const satisfies Record<string, { group: SettingsGroup; values: readonly string[]; default: string; attr?: string }>;

export type SettingsGroup = "composition" | "appearance" | "accessibility" | "experience";
export type SettingKey = keyof typeof SETTINGS_SCHEMA;
export type PortfolioSettings = { -readonly [K in SettingKey]: (typeof SETTINGS_SCHEMA)[K]["values"][number] };

export const SETTING_KEYS = Object.keys(SETTINGS_SCHEMA) as SettingKey[];

export const DEFAULT_SETTINGS: Readonly<PortfolioSettings> = Object.freeze(
  Object.fromEntries(SETTING_KEYS.map((k) => [k, SETTINGS_SCHEMA[k].default])) as PortfolioSettings,
);

/** Atributo `data-*` (sin prefijo) que proyecta cada campo en `<html>`. */
export function settingAttr(key: SettingKey): string {
  const entry = SETTINGS_SCHEMA[key];
  return "attr" in entry ? entry.attr : key;
}

export function isSettingValue<K extends SettingKey>(key: K, value: unknown): value is PortfolioSettings[K] {
  return typeof value === "string" && (SETTINGS_SCHEMA[key].values as readonly string[]).includes(value);
}

export function isLayoutId(value: unknown): value is LayoutId {
  return isSettingValue("layout", value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Lectura tolerante (almacenamiento local): cada campo inválido o ausente vuelve a su
 * valor por defecto. Nunca lanza: un valor corrupto no puede romper la página.
 */
export function coerceSettings(value: unknown): PortfolioSettings {
  const source = isRecord(value) && isRecord(value["settings"]) ? value["settings"] : value;
  const out = { ...DEFAULT_SETTINGS } as PortfolioSettings;
  if (!isRecord(source)) return out;
  for (const key of SETTING_KEYS) {
    const v = source[key];
    if (isSettingValue(key, v)) (out as Record<SettingKey, string>)[key] = v;
  }
  return out;
}

export type SettingsValidation = { ok: true; value: PortfolioSettings; warnings: string[] } | { ok: false; errors: string[] };

/**
 * Validación estricta (importación JSON y enlaces compartidos): versión conocida, campos
 * conocidos y valores admitidos. Los campos ausentes toman el valor por defecto (aviso);
 * cualquier campo desconocido o valor no admitido invalida el documento completo.
 */
export function validateSettings(value: unknown): SettingsValidation {
  if (!isRecord(value)) return { ok: false, errors: ["El documento no es un objeto JSON."] };
  const errors: string[] = [];
  const warnings: string[] = [];
  if (value["v"] !== SETTINGS_VERSION) errors.push(`Versión no admitida: se esperaba v=${SETTINGS_VERSION}.`);
  const settings = value["settings"];
  if (!isRecord(settings)) {
    errors.push("Falta el objeto `settings`.");
    return { ok: false, errors };
  }
  for (const [key, v] of Object.entries(settings)) {
    if (!(SETTING_KEYS as string[]).includes(key)) {
      errors.push(`Campo desconocido: ${key}.`);
      continue;
    }
    const k = key as SettingKey;
    if (!isSettingValue(k, v)) errors.push(`Valor no admitido en ${key}: ${JSON.stringify(v)} (admitidos: ${SETTINGS_SCHEMA[k].values.join(", ")}).`);
  }
  for (const key of SETTING_KEYS) if (!(key in settings)) warnings.push(`${key} ausente: se usa «${SETTINGS_SCHEMA[key].default}».`);
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: coerceSettings(settings), warnings };
}

/** Sólo los campos que difieren del valor por defecto (lo que viaja en URL y en almacenamiento). */
export function diffSettings(settings: PortfolioSettings): Partial<PortfolioSettings> {
  return Object.fromEntries(SETTING_KEYS.filter((k) => settings[k] !== DEFAULT_SETTINGS[k]).map((k) => [k, settings[k]])) as Partial<PortfolioSettings>;
}

/** Documento exportable: versión + configuración completa (+ tema opcional, validado aparte). */
export function exportSettings(settings: PortfolioSettings, theme?: Record<string, unknown>): string {
  return JSON.stringify({ v: SETTINGS_VERSION, settings, ...(theme ? { theme } : {}) }, null, 2);
}

/* ---- Enlace compartible: base64url del JSON de diferencias, sin dependencias ---- */

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeSettings(settings: PortfolioSettings): string {
  return toBase64Url(JSON.stringify(diffSettings(settings)));
}

/** Decodifica `?cfg=`; devuelve `null` si el valor no es válido (longitud acotada). */
export function decodeSettings(value: string): PortfolioSettings | null {
  if (!value || value.length > 600 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(value));
    const result = validateSettings({ v: SETTINGS_VERSION, settings: parsed });
    return result.ok ? result.value : null;
  } catch {
    return null;
  }
}

/**
 * Subconjunto que el host propaga a los microfrontends dentro de THEME/HOST_READY
 * (campo aditivo `appearance`): los cuatro frameworks escalan los mismos tokens.
 */
export const FRAME_APPEARANCE_KEYS = ["density", "radius", "shadow", "motion", "reduceMotion", "contrast", "textScale", "focus", "font"] as const satisfies readonly SettingKey[];
export type FrameAppearance = Pick<PortfolioSettings, (typeof FRAME_APPEARANCE_KEYS)[number]>;

export function pickFrameAppearance(settings: PortfolioSettings): FrameAppearance {
  return Object.fromEntries(FRAME_APPEARANCE_KEYS.map((k) => [k, settings[k]])) as FrameAppearance;
}

/** Valida `appearance` recibido por postMessage: objeto con exactamente claves conocidas y valores admitidos. */
export function isFrameAppearance(value: unknown): value is FrameAppearance {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  return keys.length === FRAME_APPEARANCE_KEYS.length && FRAME_APPEARANCE_KEYS.every((k) => isSettingValue(k, value[k]));
}

/**
 * Proyecta la configuración en atributos `data-*` de un elemento (normalmente `<html>`).
 * Idempotente: sólo escribe lo que cambia. Los valores por defecto también se escriben,
 * de modo que el CSS puede apoyarse en selectores explícitos.
 */
export function applySettingsToElement(el: HTMLElement, settings: Partial<PortfolioSettings>): void {
  for (const key of SETTING_KEYS) {
    const value = settings[key];
    if (value === undefined) continue;
    const name = `data-${settingAttr(key)}`;
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }
}

/**
 * Script autosuficiente (sin imports) que aplica la configuración guardada antes del primer
 * pintado. Recibe el esquema serializado: una sola fuente de verdad con el modelo tipado.
 */
export function settingsInitSnippet(): string {
  const schema = Object.fromEntries(SETTING_KEYS.map((k) => [k, [settingAttr(k), SETTINGS_SCHEMA[k].values, SETTINGS_SCHEMA[k].default]]));
  return `(function(){try{var r=document.documentElement;var S=${JSON.stringify(schema)};var x={};try{x=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_STORAGE_KEY)})||'{}')||{};}catch(e){}var q=new URLSearchParams(location.search).get(${JSON.stringify(SETTINGS_URL_PARAM)});if(q){r.dataset.settingsPending='';}for(var k in S){var a=S[k];var v=x[k];r.setAttribute('data-'+a[0],a[1].indexOf(v)>-1?v:a[2]);}}catch(e){}})();`;
}
