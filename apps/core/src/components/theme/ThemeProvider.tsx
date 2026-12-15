"use client";

import {
  applyPortfolioTheme,
  CUSTOM_PALETTE_STORAGE_KEY,
  DEFAULT_CUSTOM_SEED,
  DEFAULT_PALETTE,
  derivePalette,
  getSystemTheme,
  isPaletteSeed,
  isThemePalette,
  isThemePreference,
  PALETTE_STORAGE_KEY,
  PRESET_PALETTES,
  resolveTheme,
  THEME_STORAGE_KEY,
  type PaletteSeed,
  type ThemeMode,
  type ThemePalette,
  type ThemePreference,
} from "@portfolio/contracts";
import { createContext, use, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

type ThemeContextValue = {
  preference: ThemePreference;
  theme: ThemeMode;
  palette: ThemePalette;
  /** Semilla de la paleta personalizada (la última guardada o la de defecto). */
  customSeed: PaletteSeed;
  setPreference: (preference: ThemePreference) => void;
  setPalette: (palette: ThemePalette) => void;
  /** Guarda la semilla y activa la paleta personalizada. Se aplica al instante (sin transición). */
  setCustomSeed: (seed: PaletteSeed) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Previsualización de Configuración: `?preview-theme=light|dark` fija el modo dentro de ese
 * documento (las dos laptops del comparador). No se guarda nada: layout, paleta y ajustes
 * siguen llegando del almacenamiento compartido, así que ambas vistas reflejan cada cambio.
 */
export const PREVIEW_THEME_PARAM = "preview-theme";

function previewMode(): ThemeMode | null {
  try {
    const q = new URLSearchParams(window.location.search).get(PREVIEW_THEME_PARAM);
    return q === "light" || q === "dark" ? q : null;
  } catch {
    return null;
  }
}

/**
 * Script bloqueante que fija modo y paleta antes del primer pintado (sin destello).
 * Para la paleta personalizada aplica los tokens ya derivados que se guardaron al elegirla
 * (`{ seed, light, dark }`): el script no necesita el generador. Debe ser autosuficiente.
 */
export const themeInitScript = `(function(){var r=document.documentElement;try{if(window.self!==window.top)r.dataset.embedded='';}catch(e){r.dataset.embedded='';}try{var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var c=localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var q=new URLSearchParams(location.search).get(${JSON.stringify(PREVIEW_THEME_PARAM)});if(q==='light'||q==='dark')p=q;var t=(p==='light'||p==='dark')?p:(d?'dark':'light');r.dataset.theme=t;r.classList.toggle('dark',t==='dark');r.style.colorScheme=t;var ok=${JSON.stringify([...PRESET_PALETTES, "custom"])};r.dataset.palette=ok.indexOf(c)>-1?c:${JSON.stringify(DEFAULT_PALETTE)};if(c==='custom'){var x=JSON.parse(localStorage.getItem(${JSON.stringify(CUSTOM_PALETTE_STORAGE_KEY)})||'null');var m=x&&x[t];if(m){for(var k in m){if(k.indexOf('--')===0)r.style.setProperty(k,String(m[k]));}r.dataset.customPalette='init';}else{r.dataset.palette=${JSON.stringify(DEFAULT_PALETTE)};}}r.dataset.js='';}catch(e){}})();`;

/* Store externo: preferencias persistidas + preferencia del sistema. */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readPreference(): ThemePreference {
  const forced = previewMode();
  if (forced) return forced;
  const stored = read(THEME_STORAGE_KEY);
  return isThemePreference(stored) ? stored : "system";
}

function readCustomSeed(): PaletteSeed | null {
  try {
    const parsed: unknown = JSON.parse(read(CUSTOM_PALETTE_STORAGE_KEY) ?? "null");
    const seed = typeof parsed === "object" && parsed !== null ? (parsed as { seed?: unknown }).seed : null;
    return isPaletteSeed(seed) ? seed : null;
  } catch {
    return null;
  }
}

function readPalette(): ThemePalette {
  const stored = read(PALETTE_STORAGE_KEY);
  if (stored === "custom" && !readCustomSeed()) return DEFAULT_PALETTE;
  return isThemePalette(stored) ? stored : DEFAULT_PALETTE;
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* almacenamiento no disponible: el cambio aplica sólo a la sesión */
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  // Otra pestaña cambió la preferencia: se sincroniza sin recargar.
  const keys = [THEME_STORAGE_KEY, PALETTE_STORAGE_KEY, CUSTOM_PALETTE_STORAGE_KEY];
  const onStorage = (e: StorageEvent) => e.key !== null && keys.includes(e.key) && emit();
  media.addEventListener("change", emit);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", emit);
    window.removeEventListener("storage", onStorage);
  };
}

const seedKey = (s: PaletteSeed | null) => (s ? `${s.base}${s.ink}${s.accent}` : "");
const getSnapshot = () => `${readPreference()}|${getSystemTheme()}|${readPalette()}|${seedKey(readCustomSeed())}`;
const getServerSnapshot = () => `system|light|${DEFAULT_PALETTE}|`;

function parseSeedKey(key: string): PaletteSeed | null {
  const seed = { base: key.slice(0, 7), ink: key.slice(7, 14), accent: key.slice(14, 21) };
  return isPaletteSeed(seed) ? seed : null;
}

/**
 * Aplica el tema con una transición acotada. Con View Transitions (Chromium, Safari 18)
 * el cambio es un fundido de una sola captura; si no, se animan sólo los colores durante
 * 320 ms mediante `data-theme-transition`. Con reduced-motion, cambio inmediato. Retocar la
 * semilla personalizada (mismo modo y paleta) también es inmediato: el usuario arrastra.
 */
function commitTheme(mode: ThemeMode, palette: ThemePalette, seed: PaletteSeed | null) {
  const root = document.documentElement;
  const custom = palette === "custom" ? (seed ?? undefined) : undefined;
  const apply = () => applyPortfolioTheme(mode, palette, custom);
  const same = root.dataset["theme"] === mode && root.dataset["palette"] === palette;
  if (same) return apply(); // sólo la semilla (o nada) cambió: idempotente e instantáneo
  // Preferencias del Configuration Center: sin transiciones o sin movimiento → cambio inmediato.
  const d = root.dataset;
  // `data-vt-batch`: el cambio ya va dentro de una View Transition de la configuración (settings/view-transition.ts).
  const reduce =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches || d["transitions"] === "off" || d["motion"] === "off" || d["reduceMotion"] === "always" || "vtBatch" in d;
  if (reduce) return apply();
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (typeof doc.startViewTransition === "function") {
    // El círculo del nuevo tema nace en el botón del selector (o arriba a la derecha).
    const origin = document.querySelector("[data-theme-origin]")?.getBoundingClientRect();
    if (origin) {
      root.style.setProperty("--vt-x", `${Math.round(origin.left + origin.width / 2)}px`);
      root.style.setProperty("--vt-y", `${Math.round(origin.top + origin.height / 2)}px`);
    }
    root.setAttribute("data-theme-vt", "");
    const vt = doc.startViewTransition(apply) as { finished?: Promise<unknown> };
    void vt.finished?.finally(() => root.removeAttribute("data-theme-vt"));
    return;
  }
  root.setAttribute("data-theme-transition", "");
  apply();
  window.setTimeout(() => root.removeAttribute("data-theme-transition"), 320);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [pref, , pal, key] = snapshot.split("|") as [ThemePreference, ThemeMode, ThemePalette, string];
  const theme = resolveTheme(pref);
  const palette = pal;
  // Identidad estable mientras la semilla no cambie (la clave es su valor).
  const customSeed = useMemo(() => parseSeedKey(key) ?? DEFAULT_CUSTOM_SEED, [key]);

  useEffect(() => {
    // Se lee el estado real (no el snapshot de hidratación) para no aplicar un tema transitorio.
    commitTheme(resolveTheme(readPreference()), readPalette(), readCustomSeed());
  }, [snapshot]);

  const setPreference = useCallback((next: ThemePreference) => {
    if (previewMode()) return; // una previsualización nunca cambia la preferencia guardada
    write(THEME_STORAGE_KEY, next === "system" ? null : next);
    emit();
  }, []);

  const setCustomSeed = useCallback((seed: PaletteSeed) => {
    if (!isPaletteSeed(seed)) return;
    // Se guardan también los tokens derivados de ambos modos: el script sin destello los aplica tal cual.
    write(CUSTOM_PALETTE_STORAGE_KEY, JSON.stringify({ seed, light: derivePalette(seed, "light"), dark: derivePalette(seed, "dark") }));
    write(PALETTE_STORAGE_KEY, "custom");
    emit();
  }, []);

  const setPalette = useCallback(
    (next: ThemePalette) => {
      if (next === "custom") return setCustomSeed(readCustomSeed() ?? DEFAULT_CUSTOM_SEED);
      write(PALETTE_STORAGE_KEY, next === DEFAULT_PALETTE ? null : next);
      emit();
    },
    [setCustomSeed],
  );

  const value = useMemo(
    () => ({ preference: pref, theme, palette, customSeed, setPreference, setPalette, setCustomSeed }),
    [pref, theme, palette, customSeed, setPreference, setPalette, setCustomSeed],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}
