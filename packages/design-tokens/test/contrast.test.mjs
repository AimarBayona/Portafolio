// Verificación WCAG 2.2 AA de todas las combinaciones paleta × modo de tokens.css.
// Resuelve la cascada tal como la aplica el navegador (ver cabecera de tokens.css) y
// calcula el contraste de cada par texto/fondo que usan los componentes.
// Sin dependencias: `node --test`.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { currentGenerated, readSeeds, renderGenerated } from "../scripts/generate-palettes.mjs";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Declaraciones `--x: valor` del primer bloque cuyo selector coincide exactamente. */
function block(selector) {
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (const [, sel, body] of css.matchAll(re)) {
    const selectors = sel.split(",").map((s) => s.trim());
    if (selectors.includes(selector)) {
      return Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));
    }
  }
  throw new Error(`Bloque no encontrado: ${selector}`);
}

const PALETTES = ["ivory", "forest", "eclipse", ...readSeeds().map((p) => p.id)];
const MODES = ["light", "dark"];

const base = block(":root");
const baseDark = block(':root[data-theme="dark"]');

function resolveTokens(palette, mode) {
  let vars = { ...base };
  if (mode === "dark") vars = { ...vars, ...baseDark };
  if (palette !== "ivory") {
    vars = { ...vars, ...block(`:root[data-palette="${palette}"]`) };
    if (mode === "dark") vars = { ...vars, ...block(`:root[data-palette="${palette}"][data-theme="dark"]`) };
  }
  return vars;
}

function value(vars, name, depth = 0) {
  const raw = vars[name];
  if (raw === undefined) throw new Error(`Token no definido: ${name}`);
  const ref = raw.match(/^var\((--[\w-]+)/);
  if (ref && depth < 8) return value(vars, ref[1], depth + 1);
  return raw;
}

function luminance(hex) {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`Se esperaba un color hex de 6 dígitos: ${hex}`);
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255]
    .map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    })
    .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i], 0);
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["--color-background", "--color-surface", "--color-surface-2"];
const TEXT = 4.5;
const UI = 3;

/** [primer plano, fondos, mínimo] */
const PAIRS = [
  ...["--color-text", "--color-text-muted", "--color-text-subtle", "--color-primary-ink"].map((fg) => [fg, SURFACES, TEXT]),
  ...["--color-danger", "--color-success", "--color-warning"].map((fg) => [fg, [...SURFACES, `${fg}-surface`], TEXT]),
  ...["professional", "complementary", "skill", "demo"].map((e) => [`--color-evidence-${e}`, ["--color-background", "--color-surface"], TEXT]),
  ...["react", "angular", "vue", "svelte", "nextjs"].map((b) => [`--brand-${b}-ink`, ["--color-background", "--color-surface"], TEXT]),
  ["--color-primary-foreground", ["--color-primary", "--color-primary-hover"], TEXT],
  ["--color-accent-foreground", ["--color-accent"], TEXT],
  ["--color-secondary-foreground", ["--color-secondary"], TEXT],
  ["--color-text-inverse", ["--color-surface-inverse"], TEXT],
  ["--color-text", ["--color-primary-soft"], TEXT],
  ["--color-primary-ink", ["--color-primary-soft"], TEXT],
  ["--color-ring", ["--color-background", "--color-surface"], UI],
  // Acento legible sobre el color estructural del 30 % (bandas inversas, contacto).
  ["--color-accent-inverse", ["--color-surface-inverse"], TEXT],
];

for (const palette of PALETTES) {
  for (const mode of MODES) {
    test(`contraste AA · ${palette} ${mode}`, () => {
      const vars = resolveTokens(palette, mode);
      const failures = [];
      for (const [fg, bgs, min] of PAIRS) {
        for (const bg of bgs) {
          const ratio = contrast(value(vars, fg), value(vars, bg));
          if (ratio < min) failures.push(`${fg} sobre ${bg}: ${ratio.toFixed(2)} < ${min}`);
        }
      }
      assert.deepEqual(failures, []);
    });
  }
}

test("cada bloque oscuro de paleta redefine todo lo que define su bloque claro (sin fugas de la cascada)", () => {
  for (const palette of PALETTES.filter((p) => p !== "ivory")) {
    const light = Object.keys(block(`:root[data-palette="${palette}"]`));
    const dark = new Set(Object.keys(block(`:root[data-palette="${palette}"][data-theme="dark"]`)));
    assert.deepEqual(light.filter((k) => !dark.has(k)), [], palette);
  }
});

test("las paletas definen los canales RGB que necesita Bootstrap", () => {
  for (const palette of PALETTES) {
    for (const mode of MODES) {
      const vars = resolveTokens(palette, mode);
      for (const name of ["--color-primary", "--color-primary-ink", "--color-secondary"]) {
        const hex = value(vars, name);
        const n = parseInt(hex.slice(1), 16);
        assert.equal(value(vars, `${name}-rgb`).replace(/\s/g, ""), `${n >> 16},${(n >> 8) & 255},${n & 255}`, `${palette} ${mode} ${name}`);
      }
    }
  }
});

test("las muestras del selector (PALETTE_META en contracts) coinciden con los tokens de cada paleta", () => {
  const ts = readFileSync(new URL("../../contracts/src/theme.ts", import.meta.url), "utf8");
  for (const palette of PALETTES) {
    const m = ts.match(new RegExp(String.raw`${palette}:\s*\{[^}]*swatch:\s*\[([^\]]+)\]`));
    assert.ok(m, `swatch de ${palette} no encontrado`);
    const swatch = [...m[1].matchAll(/"(#[0-9a-f]{6})"/gi)].map(([, hex]) => hex.toLowerCase());
    assert.equal(swatch.length, 3, palette);
    const used = new Set(MODES.flatMap((mode) => Object.values(resolveTokens(palette, mode)).map((v) => v.toLowerCase())));
    for (const hex of swatch) assert.ok(used.has(hex), `${palette}: ${hex} no está en tokens.css`);
  }
});

test("las paletas generadas de tokens.css están al día con sus semillas (pnpm palettes)", () => {
  assert.equal(currentGenerated(), renderGenerated());
});
