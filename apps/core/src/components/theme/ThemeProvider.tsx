"use client";

import {
  applyPortfolioTheme,
  DEFAULT_PALETTE,
  getSystemTheme,
  isThemePalette,
  isThemePreference,
  PALETTE_STORAGE_KEY,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemeMode,
  type ThemePalette,
  type ThemePreference,
} from "@portfolio/contracts";
import { createContext, use, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

type ThemeContextValue = {
  preference: ThemePreference;
  theme: ThemeMode;
  palette: ThemePalette;
  setPreference: (preference: ThemePreference) => void;
  setPalette: (palette: ThemePalette) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Script bloqueante que fija modo y paleta antes del primer pintado (sin destello).
 * Se serializa como string: debe ser autosuficiente.
 */
export const themeInitScript = `(function(){try{var r=document.documentElement;var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var c=localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=(p==='light'||p==='dark')?p:(d?'dark':'light');r.dataset.theme=t;r.classList.toggle('dark',t==='dark');r.style.colorScheme=t;r.dataset.palette=(c==='ivory'||c==='forest'||c==='eclipse')?c:${JSON.stringify(DEFAULT_PALETTE)};r.dataset.js='';}catch(e){}})();`;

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
  const stored = read(THEME_STORAGE_KEY);
  return isThemePreference(stored) ? stored : "system";
}

function readPalette(): ThemePalette {
  const stored = read(PALETTE_STORAGE_KEY);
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
  const onStorage = (e: StorageEvent) => (e.key === THEME_STORAGE_KEY || e.key === PALETTE_STORAGE_KEY) && emit();
  media.addEventListener("change", emit);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", emit);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => `${readPreference()}:${getSystemTheme()}:${readPalette()}`;
const getServerSnapshot = () => `system:light:${DEFAULT_PALETTE}`;

/**
 * Aplica el tema con una transición acotada. Con View Transitions (Chromium, Safari 18)
 * el cambio es un fundido de una sola captura; si no, se animan sólo los colores durante
 * 260 ms mediante `data-theme-transition`. Con reduced-motion, cambio inmediato.
 */
function commitTheme(mode: ThemeMode, palette: ThemePalette) {
  const root = document.documentElement;
  if (root.dataset["theme"] === mode && root.dataset["palette"] === palette) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return applyPortfolioTheme(mode, palette);
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (typeof doc.startViewTransition === "function") {
    root.setAttribute("data-theme-vt", "");
    const vt = doc.startViewTransition(() => applyPortfolioTheme(mode, palette)) as { finished?: Promise<unknown> };
    void vt.finished?.finally(() => root.removeAttribute("data-theme-vt"));
    return;
  }
  root.setAttribute("data-theme-transition", "");
  applyPortfolioTheme(mode, palette);
  window.setTimeout(() => root.removeAttribute("data-theme-transition"), 260);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [pref, , pal] = snapshot.split(":") as [ThemePreference, ThemeMode, ThemePalette];
  const theme = resolveTheme(pref);
  const palette = pal;

  useEffect(() => {
    // Se lee el estado real (no el snapshot de hidratación) para no aplicar un tema transitorio.
    commitTheme(resolveTheme(readPreference()), readPalette());
  }, [snapshot]);

  const setPreference = useCallback((next: ThemePreference) => {
    write(THEME_STORAGE_KEY, next === "system" ? null : next);
    emit();
  }, []);

  const setPalette = useCallback((next: ThemePalette) => {
    write(PALETTE_STORAGE_KEY, next === DEFAULT_PALETTE ? null : next);
    emit();
  }, []);

  const value = useMemo(() => ({ preference: pref, theme, palette, setPreference, setPalette }), [pref, theme, palette, setPreference, setPalette]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}
