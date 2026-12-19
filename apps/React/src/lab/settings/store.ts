import {
  applyPortfolioTheme,
  applySettingsToElement,
  DEFAULT_PALETTE,
  DEFAULT_SETTINGS,
  FRAME_APPEARANCE_KEYS,
  getSystemTheme,
  isSettingValue,
  isThemeMode,
  pickFrameAppearance,
  PRESET_PALETTES,
  resolveAppPreferences,
  type EffectiveAppearance,
  type FrameAppearance,
  type PaletteSeed,
  type PresetPalette,
  type ThemeMode,
  type ThemePalette,
} from "@portfolio/contracts";
import { useSyncExternalStore } from "react";

/**
 * Preferencias visuales de React en tres niveles:
 *   heredado (host o, fuera del portafolio, sistema + valores por defecto)
 *   → sobrescritura de React (persistente o sólo esta sesión)
 *   = valor efectivo, aplicado a <html> de este documento.
 * Nada de esto viaja al host: cambiar React no modifica el portafolio ni los demás laboratorios.
 */
export const SURFACES = ["outlined", "elevated", "filled"] as const;
export type Surface = (typeof SURFACES)[number];
export type Scope = "persistent" | "session";

export type LabOverride = {
  theme?: ThemeMode;
  palette?: PresetPalette;
  appearance?: Partial<FrameAppearance>;
  surface?: Surface;
};

export type Inherited = {
  theme: ThemeMode;
  palette: ThemePalette;
  custom?: PaletteSeed;
  appearance: FrameAppearance;
  source: "host" | "system";
};

export type LabSettingsState = {
  inherited: Inherited;
  override: LabOverride;
  scope: Scope;
  effective: EffectiveAppearance & { surface: Surface };
};

const KEY = "portfolio-lab-settings:react";
const VERSION = 1;
export const DEFAULT_SURFACE: Surface = "outlined";

export function coerceOverride(raw: unknown): LabOverride {
  if (typeof raw !== "object" || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const out: LabOverride = {};
  if (isThemeMode(r["theme"])) out.theme = r["theme"];
  if (typeof r["palette"] === "string" && (PRESET_PALETTES as readonly string[]).includes(r["palette"])) out.palette = r["palette"] as PresetPalette;
  if (typeof r["surface"] === "string" && (SURFACES as readonly string[]).includes(r["surface"])) out.surface = r["surface"] as Surface;
  if (typeof r["appearance"] === "object" && r["appearance"] !== null) {
    const a: Partial<FrameAppearance> = {};
    for (const key of FRAME_APPEARANCE_KEYS) {
      const v = (r["appearance"] as Record<string, unknown>)[key];
      if (isSettingValue(key, v)) (a as Record<string, string>)[key] = v;
    }
    if (Object.keys(a).length) out.appearance = a;
  }
  return out;
}

function storages(): { local: Storage | null; session: Storage | null } {
  try {
    return { local: window.localStorage, session: window.sessionStorage };
  } catch {
    return { local: null, session: null };
  }
}

function load(): { override: LabOverride; scope: Scope } {
  const { local, session } = storages();
  try {
    const meta = JSON.parse(local?.getItem(KEY) ?? "null") as { v?: number; scope?: Scope; override?: unknown } | null;
    if (!meta || meta.v !== VERSION) return { override: {}, scope: "persistent" };
    if (meta.scope === "session") return { override: coerceOverride(JSON.parse(session?.getItem(KEY) ?? "null")), scope: "session" };
    return { override: coerceOverride(meta.override), scope: "persistent" };
  } catch {
    return { override: {}, scope: "persistent" };
  }
}

function save(override: LabOverride, scope: Scope) {
  const { local, session } = storages();
  try {
    if (scope === "session") {
      local?.setItem(KEY, JSON.stringify({ v: VERSION, scope }));
      session?.setItem(KEY, JSON.stringify(override));
    } else {
      local?.setItem(KEY, JSON.stringify({ v: VERSION, scope, override }));
      session?.removeItem(KEY);
    }
  } catch {
    /* sin almacenamiento: los cambios valen mientras la página esté abierta */
  }
}

const systemInherited = (): Inherited => ({
  theme: typeof window === "undefined" ? "light" : getSystemTheme(),
  palette: DEFAULT_PALETTE,
  appearance: pickFrameAppearance(DEFAULT_SETTINGS),
  source: "system",
});

function compute(inherited: Inherited, override: LabOverride, scope: Scope): LabSettingsState {
  const resolved = resolveAppPreferences(inherited, override);
  const surface = override.surface ?? DEFAULT_SURFACE;
  return { inherited, override, scope, effective: { ...resolved, overridden: [...resolved.overridden, ...(override.surface ? ["surface"] : [])], surface } };
}

const initial = load();
let state: LabSettingsState = compute(systemInherited(), initial.override, initial.scope);
const listeners = new Set<() => void>();

/** Proyecta el valor efectivo en <html>: los tokens compartidos hacen el resto. */
export function applyLabSettings() {
  if (typeof document === "undefined") return;
  const { effective, inherited } = state;
  // La paleta personalizada sólo puede venir del host (con su semilla).
  applyPortfolioTheme(effective.theme, effective.palette, effective.palette === "custom" ? inherited.custom : undefined);
  applySettingsToElement(document.documentElement, effective.appearance);
  document.documentElement.dataset["labSurface"] = effective.surface;
}

/** Copia sin la clave indicada (la sobrescritura no guarda valores heredados). */
function without<K extends keyof LabOverride>(o: LabOverride, key: K): LabOverride {
  const copy = { ...o };
  delete copy[key];
  return copy;
}

function set(next: LabSettingsState, persist: boolean) {
  state = next;
  if (persist) save(state.override, state.scope);
  applyLabSettings();
  listeners.forEach((l) => l());
}

export const labSettings = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Lo que llega del host (THEME/HOST_READY) o del sistema en modo independiente. */
  setInherited(theme: ThemeMode, palette?: ThemePalette, custom?: PaletteSeed, appearance?: FrameAppearance, fromHost = false) {
    const inherited: Inherited = {
      theme,
      palette: palette ?? (fromHost ? state.inherited.palette : DEFAULT_PALETTE),
      ...(custom ? { custom } : {}),
      appearance: appearance ?? (fromHost ? state.inherited.appearance : pickFrameAppearance(DEFAULT_SETTINGS)),
      source: fromHost ? "host" : "system",
    };
    set(compute(inherited, state.override, state.scope), false);
  },
  setTheme(theme: ThemeMode | undefined) {
    const rest = without(state.override, "theme");
    set(compute(state.inherited, theme ? { ...rest, theme } : rest, state.scope), true);
  },
  setPalette(palette: PresetPalette | undefined) {
    const rest = without(state.override, "palette");
    set(compute(state.inherited, palette ? { ...rest, palette } : rest, state.scope), true);
  },
  setAppearance<K extends keyof FrameAppearance>(key: K, value: FrameAppearance[K] | undefined) {
    const appearance = { ...state.override.appearance };
    if (value === undefined) delete appearance[key];
    else appearance[key] = value;
    const rest = without(state.override, "appearance");
    set(compute(state.inherited, Object.keys(appearance).length ? { ...rest, appearance } : rest, state.scope), true);
  },
  setSurface(surface: Surface | undefined) {
    const rest = without(state.override, "surface");
    set(compute(state.inherited, surface ? { ...rest, surface } : rest, state.scope), true);
  },
  setScope(scope: Scope) {
    set(compute(state.inherited, state.override, scope), true);
  },
  /** Vuelve a heredarlo todo (no toca el onboarding ni otras preferencias del laboratorio). */
  reset() {
    set(compute(state.inherited, {}, state.scope), true);
  },
};

export function useLabSettings() {
  return useSyncExternalStore(labSettings.subscribe, labSettings.get, labSettings.get);
}
