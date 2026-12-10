export type ThemeMode = "light" | "dark";
export type ThemePreference = ThemeMode | "system";

/**
 * Identidad cromática (eje independiente del modo). Cada paleta define en tokens.css
 * una variante clara y otra oscura con distribución 60/30/10.
 */
export type ThemePalette = "ivory" | "forest" | "eclipse";

export const THEME_STORAGE_KEY = "portfolio-theme";
export const PALETTE_STORAGE_KEY = "portfolio-palette";
export const DEFAULT_PALETTE: ThemePalette = "ivory";

export const THEME_PALETTES: readonly ThemePalette[] = ["ivory", "forest", "eclipse"] as const;

/**
 * Metadatos de presentación del selector. `swatch` son los tres colores de marca de la
 * paleta en proporción 60/30/10 (dominante, estructura, acento); el test de tokens
 * comprueba que coinciden con los valores de tokens.css.
 */
export const PALETTE_META: Record<ThemePalette, { index: string; name: string; description: string; swatch: readonly [string, string, string] }> = {
  ivory: { index: "01", name: "Ivory & Surf", description: "Marfil, negro piano y turquesa", swatch: ["#eee3cc", "#151515", "#00c285"] },
  forest: { index: "02", name: "Classic Forest", description: "Crema, verde abeto y rojo tomate", swatch: ["#eee2cb", "#1b4532", "#ee4129"] },
  eclipse: { index: "03", name: "Eclipse", description: "Ciruela, seda titánica y ámbar", swatch: ["#2b1c33", "#d9d3cc", "#ff8c12"] },
};

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return isThemeMode(value) || value === "system";
}

export function isThemePalette(value: unknown): value is ThemePalette {
  return typeof value === "string" && (THEME_PALETTES as readonly string[]).includes(value);
}

export function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(preference: ThemePreference): ThemeMode {
  return preference === "system" ? getSystemTheme() : preference;
}

/**
 * Aplica el tema en `<html>`: `data-theme`, clase `dark`, `color-scheme` y, si se indica,
 * `data-palette`. Sin `palette` la paleta actual no cambia (compatibilidad con hosts v2
 * que sólo envían el modo). Idempotente: no toca el DOM si nada cambia.
 */
export function applyPortfolioTheme(mode: ThemeMode, palette?: ThemePalette): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (palette && root.dataset["palette"] !== palette) root.dataset["palette"] = palette;
  if (root.dataset["theme"] === mode) return;
  root.dataset["theme"] = mode;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}
