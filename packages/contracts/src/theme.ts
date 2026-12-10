import { derivePalette, isPaletteSeed, PALETTE_TOKEN_KEYS, type PaletteSeed } from "./palette";

export type ThemeMode = "light" | "dark";
export type ThemePreference = ThemeMode | "system";

/**
 * Identidad cromática (eje independiente del modo). Cada paleta predefinida tiene en
 * tokens.css una variante clara y otra oscura con distribución 60/30/10:
 *  - ivory, forest, eclipse: ajustadas a mano.
 *  - nordic … ocean: derivadas de su semilla con `derivePalette` (scripts/generate-palettes.mjs).
 * `custom` no tiene bloque CSS: se deriva en tiempo de ejecución de la semilla del usuario.
 */
export type PresetPalette = "ivory" | "forest" | "eclipse" | "nordic" | "terracotta" | "lime" | "sakura" | "ocean";
export type ThemePalette = PresetPalette | "custom";

export const THEME_STORAGE_KEY = "portfolio-theme";
export const PALETTE_STORAGE_KEY = "portfolio-palette";
/** Paleta personalizada: `{ seed, light, dark }` con los tokens ya derivados (los lee el script sin destello). */
export const CUSTOM_PALETTE_STORAGE_KEY = "portfolio-palette-custom";
export const DEFAULT_PALETTE: PresetPalette = "ivory";
export const DEFAULT_CUSTOM_SEED: PaletteSeed = { base: "#f3efe7", ink: "#1d1b2e", accent: "#6c5ce7" };

export const PRESET_PALETTES: readonly PresetPalette[] = ["ivory", "forest", "eclipse", "nordic", "terracotta", "lime", "sakura", "ocean"] as const;
export const THEME_PALETTES: readonly ThemePalette[] = [...PRESET_PALETTES, "custom"] as const;

/** Paletas cuyo CSS genera `derivePalette` a partir de su `swatch` (= semilla base, ink, acento). */
export const GENERATED_PALETTES: readonly PresetPalette[] = ["nordic", "terracotta", "lime", "sakura", "ocean"] as const;

/**
 * Metadatos de presentación del selector. `swatch` son los tres colores de marca de la
 * paleta en proporción 60/30/10 (dominante, estructura, acento); el test de tokens
 * comprueba que coinciden con los valores de tokens.css.
 */
export const PALETTE_META: Record<PresetPalette, { index: string; name: string; description: string; swatch: readonly [string, string, string] }> = {
  ivory: { index: "01", name: "Ivory & Surf", description: "Marfil, negro piano y turquesa", swatch: ["#eee3cc", "#151515", "#00c285"] },
  forest: { index: "02", name: "Classic Forest", description: "Crema, verde abeto y rojo tomate", swatch: ["#eee2cb", "#1b4532", "#ee4129"] },
  eclipse: { index: "03", name: "Eclipse", description: "Ciruela, seda titánica y ámbar", swatch: ["#2b1c33", "#d9d3cc", "#ff8c12"] },
  nordic: { index: "04", name: "Nordic Fjord", description: "Niebla, pizarra y azul glaciar", swatch: ["#e6ebef", "#16212c", "#3b82f6"] },
  terracotta: { index: "05", name: "Terracotta", description: "Arcilla clara, cacao y barro cocido", swatch: ["#f2e7dc", "#2e1d16", "#d9623b"] },
  lime: { index: "06", name: "Midnight Lime", description: "Grafito, tiza y lima eléctrica", swatch: ["#111316", "#e8e8e3", "#b5f23d"] },
  sakura: { index: "07", name: "Sakura Ink", description: "Pétalo, tinta ciruela y frambuesa", swatch: ["#f7eaec", "#2b1a20", "#e0457b"] },
  ocean: { index: "08", name: "Deep Ocean", description: "Abismo, espuma y cian", swatch: ["#0e1c2b", "#d8e4ee", "#2ec4d6"] },
};

export function seedOf(palette: PresetPalette): PaletteSeed {
  const [base, ink, accent] = PALETTE_META[palette].swatch;
  return { base, ink, accent };
}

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

let lastCustomSeed: PaletteSeed | null = null;

/** Tokens aplicados en línea por la paleta personalizada (se retiran al cambiar de paleta). */
function applyCustomTokens(root: HTMLElement, mode: ThemeMode, seed: PaletteSeed | null): void {
  if (!seed) {
    if (root.dataset["customPalette"] === undefined) return;
    for (const key of PALETTE_TOKEN_KEYS) root.style.removeProperty(key);
    delete root.dataset["customPalette"];
    return;
  }
  const signature = `${seed.base}${seed.ink}${seed.accent}:${mode}`;
  if (root.dataset["customPalette"] === signature) return;
  const tokens = derivePalette(seed, mode);
  for (const key of PALETTE_TOKEN_KEYS) root.style.setProperty(key, tokens[key]);
  root.dataset["customPalette"] = signature;
}

/**
 * Aplica el tema en `<html>`: `data-theme`, clase `dark`, `color-scheme` y, si se indica,
 * `data-palette`. Con `palette: "custom"` y una semilla válida, los tokens derivados se
 * aplican en línea (prevalecen sobre cualquier bloque de tokens.css). Sin `palette` la
 * paleta actual no cambia (compatibilidad con hosts v2 que sólo envían el modo).
 * Idempotente: no toca el DOM si nada cambia.
 */
export function applyPortfolioTheme(mode: ThemeMode, palette?: ThemePalette, custom?: PaletteSeed): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (palette && root.dataset["palette"] !== palette) root.dataset["palette"] = palette;
  const active = palette ?? root.dataset["palette"];
  if (isPaletteSeed(custom)) lastCustomSeed = custom;
  // Un cambio sólo de modo con la paleta personalizada activa re-deriva con la última semilla.
  if (active === "custom") {
    if (lastCustomSeed) applyCustomTokens(root, mode, lastCustomSeed);
  } else applyCustomTokens(root, mode, null);
  if (root.dataset["theme"] === mode) return;
  root.dataset["theme"] = mode;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}
