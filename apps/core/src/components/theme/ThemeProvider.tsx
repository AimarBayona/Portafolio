"use client";

import {
  applyPortfolioTheme,
  getSystemTheme,
  isThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemeMode,
  type ThemePreference,
} from "@portfolio/contracts";
import { createContext, use, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

type ThemeContextValue = {
  preference: ThemePreference;
  theme: ThemeMode;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Script bloqueante que fija el tema antes del primer pintado (sin parpadeo).
 * Se serializa como string: debe ser autosuficiente.
 */
export const themeInitScript = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var p=localStorage.getItem(k);var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=(p==='light'||p==='dark')?p:(d?'dark':'light');var r=document.documentElement;r.dataset.theme=t;r.classList.toggle('dark',t==='dark');r.style.colorScheme=t;r.dataset.js='';}catch(e){}})();`;

/* Store externo: preferencia persistida + preferencia del sistema. */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onStorage = (e: StorageEvent) => e.key === THEME_STORAGE_KEY && emit();
  media.addEventListener("change", emit);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", emit);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => `${readPreference()}:${getSystemTheme()}`;
const getServerSnapshot = () => "system:light";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const preference = snapshot.split(":")[0] as ThemePreference;
  const theme = resolveTheme(preference);

  useEffect(() => {
    // Se lee el estado real (no el snapshot de hidratación) para no aplicar un tema transitorio.
    const actual = resolveTheme(readPreference());
    const root = document.documentElement;
    if (root.dataset["theme"] === actual) return;
    // Transición de colores acotada al cambio de tema; se retira al terminar.
    root.setAttribute("data-theme-transition", "");
    applyPortfolioTheme(actual);
    const id = window.setTimeout(() => root.removeAttribute("data-theme-transition"), 260);
    return () => window.clearTimeout(id);
  }, [snapshot]);

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      if (next === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* almacenamiento no disponible: el cambio aplica sólo a la sesión */
    }
    emit();
  }, []);

  const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme, setPreference]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}
