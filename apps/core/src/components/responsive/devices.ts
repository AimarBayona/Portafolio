/** Presets de dispositivo (px CSS, no físicos) y utilidades puras del laboratorio. */
export type DeviceCategory = "phone" | "tablet" | "laptop" | "desktop" | "tv";

export type Device = { id: string; name: string; category: DeviceCategory; width: number; height: number };

export const DEVICES: Device[] = [
  { id: "phone-s", name: "Smartphone compacto", category: "phone", width: 320, height: 568 },
  { id: "phone", name: "Smartphone", category: "phone", width: 390, height: 844 },
  { id: "phone-land", name: "Smartphone horizontal", category: "phone", width: 844, height: 390 },
  { id: "tablet", name: "Tablet vertical", category: "tablet", width: 768, height: 1024 },
  { id: "tablet-land", name: "Tablet horizontal", category: "tablet", width: 1024, height: 768 },
  { id: "laptop", name: "Laptop", category: "laptop", width: 1440, height: 900 },
  { id: "desktop", name: "Desktop", category: "desktop", width: 1920, height: 1080 },
  { id: "tv", name: "Pantalla grande / TV", category: "tv", width: 3840, height: 2160 },
];

export const LIMITS = { minWidth: 320, maxWidth: 3840, minHeight: 320, maxHeight: 2160 } as const;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Proporciones habituales para etiquetar resoluciones cuya fracción exacta es ilegible (390×844). */
const COMMON: [number, number][] = [
  [1, 1], [5, 4], [4, 3], [3, 2], [16, 10], [16, 9], [2, 1], [19.5, 9], [21, 9],
];

/** "16:9" exacto si la fracción es legible; si no, "≈ 9:19.5" con la proporción más cercana. */
export function aspectLabel(width: number, height: number): string {
  const d = gcd(width, height);
  const [w, h] = [width / d, height / d];
  if (w <= 21 && h <= 21) return `${w}:${h}`;
  const ratio = Math.max(width, height) / Math.min(width, height);
  const [a, b] = COMMON.reduce((best, cur) => (Math.abs(cur[0] / cur[1] - ratio) < Math.abs(best[0] / best[1] - ratio) ? cur : best));
  return width >= height ? `≈ ${a}:${b}` : `≈ ${b}:${a}`;
}

export function orientationLabel(width: number, height: number): string {
  if (width === height) return "Cuadrada";
  return width > height ? "Horizontal" : "Vertical";
}

/** Breakpoints de Tailwind (los mismos del sistema de diseño, ver --bp-*). */
const BREAKPOINTS: [string, number][] = [
  ["2xl", 1536],
  ["xl", 1280],
  ["lg", 1024],
  ["md", 768],
  ["sm", 640],
];

export function activeBreakpoint(width: number): string {
  return BREAKPOINTS.find(([, min]) => width >= min)?.[0] ?? "base";
}
