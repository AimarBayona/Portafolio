export type ThemeMode = "light" | "dark";
export type ThemePreference = ThemeMode | "system";

export const THEME_STORAGE_KEY = "portfolio-theme";

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return isThemeMode(value) || value === "system";
}

export function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(preference: ThemePreference): ThemeMode {
  return preference === "system" ? getSystemTheme() : preference;
}

/** Aplica el tema en `<html>` (atributo `data-theme`, clase `dark` y `color-scheme`). */
export function applyPortfolioTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (root.dataset["theme"] === mode) return;
  root.dataset["theme"] = mode;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}
