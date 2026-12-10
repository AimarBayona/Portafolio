/**
 * Generador de paletas: de tres colores semilla (60 / 30 / 10) a los tokens de color del
 * sistema, en modo claro u oscuro, con contraste WCAG AA garantizado por construcción.
 *
 * Lo usan:
 *  - scripts/generate-palettes.mjs (design-tokens): escribe en tokens.css las paletas
 *    predefinidas derivadas, que así siguen siendo CSS puro (sin destello) y las verifica
 *    el test de contraste.
 *  - applyPortfolioTheme (paleta personalizada): host y frames derivan los mismos tokens
 *    a partir de la semilla que viaja en THEME.
 *
 * Sin dependencias ni sintaxis no borrable: Node lo ejecuta directamente (type stripping).
 */

/** Colores semilla: dominante (60 %), estructura/texto (30 %) y acento (10 %). */
export type PaletteSeed = { base: string; ink: string; accent: string };

type Rgb = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

export function isPaletteSeed(value: unknown): value is PaletteSeed {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return isHexColor(v["base"]) && isHexColor(v["ink"]) && isHexColor(v["accent"]);
}

function toRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

/** Mezcla lineal en sRGB: `t` = proporción de `b`. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * t) as Rgb);
}

export function luminance(hex: string): number {
  return toRgb(hex)
    .map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    })
    .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i]!, 0);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Desplaza `fg` hacia `toward` en pasos pequeños hasta alcanzar `min` contra todos los
 * fondos. Conserva el tono todo lo posible: sólo se aleja lo imprescindible.
 */
function ensure(fg: string, bgs: string[], min: number, toward: string): string {
  const target = min + 0.08; // margen frente a redondeos
  for (let t = 0; t <= 1; t += 0.02) {
    const c = mix(fg, toward, t);
    if (bgs.every((bg) => contrast(c, bg) >= target)) return c;
  }
  return toward;
}

const rgbList = (hex: string) => toRgb(hex).join(", ");
const rgbSpace = (hex: string) => toRgb(hex).join(" ");

/** Tonos de referencia para estados, evidencia y marcas de framework (se ajustan por contraste). */
const HUES = {
  danger: "#d92d20",
  success: "#15803d",
  warning: "#b45309",
  complementary: "#2f5bd3",
  demo: "#7c3aed",
  react: "#149eca",
  angular: "#dd0031",
  vue: "#42b883",
  svelte: "#ff3e00",
} as const;

/** Claves que produce derivePalette (las mismas que define cada paleta en tokens.css). */
export const PALETTE_TOKEN_KEYS = [
  "--color-background", "--color-surface", "--color-surface-2", "--color-surface-inverse",
  "--color-text", "--color-text-muted", "--color-text-subtle", "--color-text-inverse",
  "--color-border", "--color-border-strong",
  "--color-primary", "--color-primary-rgb", "--color-primary-hover", "--color-primary-foreground",
  "--color-primary-ink", "--color-primary-ink-rgb", "--color-primary-soft",
  "--color-secondary", "--color-secondary-rgb", "--color-secondary-foreground",
  "--color-accent", "--color-accent-foreground", "--color-accent-inverse", "--color-ring", "--color-overlay",
  "--color-danger", "--color-danger-surface", "--color-success", "--color-success-surface",
  "--color-warning", "--color-warning-surface",
  "--color-evidence-professional", "--color-evidence-complementary", "--color-evidence-skill", "--color-evidence-demo",
  "--brand-nextjs-ink", "--brand-react-ink", "--brand-angular-ink", "--brand-vue-ink", "--brand-svelte-ink",
  "--state-hover-overlay", "--shadow-sm", "--shadow-md", "--shadow-lg",
] as const;

export type PaletteTokens = Record<(typeof PALETTE_TOKEN_KEYS)[number], string>;

/**
 * Deriva los tokens de una paleta. El 60 y el 30 se intercambian según el modo: en claro
 * el fondo es el más luminoso de los dos; en oscuro, el menos. El acento (10 %) rellena
 * botones tal cual y, para texto, se usa su variante `ink` ajustada a 4,5:1.
 */
export function derivePalette(seed: PaletteSeed, mode: "light" | "dark"): PaletteTokens {
  const [lightSeed, darkSeed] = luminance(seed.base) >= luminance(seed.ink) ? [seed.base, seed.ink] : [seed.ink, seed.base];
  const isLight = mode === "light";
  const fgSeed = isLight ? darkSeed : lightSeed;
  const toward = isLight ? "#000000" : "#ffffff";
  const away = isLight ? "#ffffff" : "#000000";
  // Un fondo de luminancia media no admite texto AA en ningún tono: se aclara (modo claro)
  // u oscurece (modo oscuro) lo mínimo. Las semillas predefinidas no se modifican.
  const bg = ensure(isLight ? lightSeed : darkSeed, [toward], 9, away);

  const surface = isLight ? mix(bg, "#ffffff", 0.42) : mix(bg, fgSeed, 0.05);
  const surface2 = isLight ? mix(bg, fgSeed, 0.07) : mix(bg, fgSeed, 0.11);

  // Relleno del acento: se elige el primer plano con más contraste; si ninguno llega a
  // 4,5:1, el relleno se aleja de él lo justo (las semillas predefinidas no lo necesitan).
  const fgCandidates = [darkSeed, lightSeed, "#111111", "#ffffff"];
  const primaryFg = fgCandidates.reduce((best, c) => (contrast(c, seed.accent) > contrast(best, seed.accent) ? c : best));
  const fgIsDark = luminance(primaryFg) < 0.5;
  const primary = ensure(seed.accent, [primaryFg], 4.5, fgIsDark ? "#ffffff" : "#000000");
  const primaryHover = mix(primary, fgIsDark ? "#ffffff" : "#000000", 0.14);
  const primarySoft = mix(bg, primary, isLight ? 0.16 : 0.2);

  // El tinte del acento (chips, resaltados) cuenta como superficie para todo el texto.
  const surfaces = [bg, surface, surface2, primarySoft];
  const text = ensure(fgSeed, surfaces, 7, toward);
  const muted = ensure(mix(text, bg, 0.28), surfaces, 4.5, toward);
  const subtle = ensure(mix(text, bg, 0.4), surfaces, 4.5, toward);
  const inverse = text;
  const textInverse = ensure(bg, [inverse], 4.5, away);
  const primaryInk = ensure(primary, surfaces, 4.5, toward);
  const accentInverse = ensure(primary, [inverse], 4.5, isLight ? "#ffffff" : "#000000");

  const status = (hue: string) => {
    const tint = mix(bg, hue, isLight ? 0.14 : 0.2);
    return [ensure(hue, [...surfaces, tint], 4.5, toward), tint] as const;
  };
  const [danger, dangerSurface] = status(HUES.danger);
  const [success, successSurface] = status(HUES.success);
  const [warning, warningSurface] = status(HUES.warning);
  const onBg = (hue: string) => ensure(hue, surfaces, 4.5, toward);

  const shade = rgbSpace(isLight ? darkSeed : "#000000");
  const shadows = isLight
    ? {
        sm: `0 1px 2px rgb(${shade} / 0.07)`,
        md: `0 1px 2px rgb(${shade} / 0.05), 0 6px 16px -4px rgb(${shade} / 0.12)`,
        lg: `0 2px 4px rgb(${shade} / 0.05), 0 18px 40px -12px rgb(${shade} / 0.22)`,
      }
    : {
        sm: "0 1px 2px rgb(0 0 0 / 0.4)",
        md: "0 1px 2px rgb(0 0 0 / 0.3), 0 8px 20px -6px rgb(0 0 0 / 0.55)",
        lg: "0 2px 4px rgb(0 0 0 / 0.3), 0 24px 48px -16px rgb(0 0 0 / 0.7)",
      };

  return {
    "--color-background": bg,
    "--color-surface": surface,
    "--color-surface-2": surface2,
    "--color-surface-inverse": inverse,
    "--color-text": text,
    "--color-text-muted": muted,
    "--color-text-subtle": subtle,
    "--color-text-inverse": textInverse,
    "--color-border": mix(bg, text, 0.14),
    "--color-border-strong": mix(bg, text, 0.38),
    "--color-primary": primary,
    "--color-primary-rgb": rgbList(primary),
    "--color-primary-hover": primaryHover,
    "--color-primary-foreground": primaryFg,
    "--color-primary-ink": primaryInk,
    "--color-primary-ink-rgb": rgbList(primaryInk),
    "--color-primary-soft": primarySoft,
    "--color-secondary": inverse,
    "--color-secondary-rgb": rgbList(inverse),
    "--color-secondary-foreground": textInverse,
    "--color-accent": primary,
    "--color-accent-foreground": primaryFg,
    "--color-accent-inverse": accentInverse,
    "--color-ring": primaryInk,
    "--color-overlay": `rgb(${rgbSpace(darkSeed)} / ${isLight ? 0.5 : 0.6})`,
    "--color-danger": danger,
    "--color-danger-surface": dangerSurface,
    "--color-success": success,
    "--color-success-surface": successSurface,
    "--color-warning": warning,
    "--color-warning-surface": warningSurface,
    "--color-evidence-professional": success,
    "--color-evidence-complementary": onBg(HUES.complementary),
    "--color-evidence-skill": subtle,
    "--color-evidence-demo": onBg(HUES.demo),
    "--brand-nextjs-ink": text,
    "--brand-react-ink": onBg(HUES.react),
    "--brand-angular-ink": onBg(HUES.angular),
    "--brand-vue-ink": onBg(HUES.vue),
    "--brand-svelte-ink": onBg(HUES.svelte),
    "--state-hover-overlay": isLight ? `rgb(${rgbSpace(darkSeed)} / 0.05)` : "rgb(255 255 255 / 0.05)",
    "--shadow-sm": shadows.sm,
    "--shadow-md": shadows.md,
    "--shadow-lg": shadows.lg,
  };
}
