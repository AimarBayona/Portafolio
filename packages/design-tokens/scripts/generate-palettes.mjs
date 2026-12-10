// Genera en tokens.css los bloques de las paletas derivadas (GENERATED_PALETTES) a partir
// de su semilla en PALETTE_META, con el mismo `derivePalette` que usa la paleta
// personalizada en tiempo de ejecución. Las paletas siguen siendo CSS puro: sin destello
// al cargar y verificadas por test/contrast.test.mjs.
//
//   pnpm --filter @portfolio/design-tokens palettes          → reescribe la sección generada
//   (test) renderGenerated() se compara con tokens.css       → detecta semillas sin regenerar
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { derivePalette } from "../../contracts/src/palette.ts";

const START = "/* @generated palettes:start — no editar: scripts/generate-palettes.mjs */";
const END = "/* @generated palettes:end */";
const TOKENS = new URL("../src/tokens.css", import.meta.url);

/** Lee GENERATED_PALETTES y las semillas de theme.ts (sin importar el módulo: evita su cadena de imports). */
export function readSeeds() {
  const ts = readFileSync(new URL("../../contracts/src/theme.ts", import.meta.url), "utf8");
  const list = ts.match(/GENERATED_PALETTES[^=]*=\s*\[([^\]]+)\]/);
  if (!list) throw new Error("GENERATED_PALETTES no encontrado en theme.ts");
  const ids = [...list[1].matchAll(/"([a-z]+)"/g)].map(([, id]) => id);
  return ids.map((id) => {
    const m = ts.match(new RegExp(String.raw`${id}:\s*\{[^}]*name:\s*"([^"]+)"[^}]*swatch:\s*\[([^\]]+)\]`));
    if (!m) throw new Error(`PALETTE_META.${id} no encontrado`);
    const [base, ink, accent] = [...m[2].matchAll(/"(#[0-9a-f]{6})"/gi)].map(([, hex]) => hex.toLowerCase());
    return { id, name: m[1], seed: { base, ink, accent } };
  });
}

function blockCss(selector, tokens) {
  return `${selector} {\n${Object.entries(tokens).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`;
}

export function renderGenerated() {
  const parts = readSeeds().flatMap(({ id, name, seed }) => [
    `/* ${name} · semilla ${seed.base} / ${seed.ink} / ${seed.accent} */`,
    blockCss(`:root[data-palette="${id}"]`, derivePalette(seed, "light")),
    "",
    blockCss(`:root[data-palette="${id}"][data-theme="dark"]`, derivePalette(seed, "dark")),
    "",
  ]);
  return `${START}\n${parts.join("\n").trimEnd()}\n${END}`;
}

export function currentGenerated(css = readFileSync(TOKENS, "utf8")) {
  const a = css.indexOf(START);
  const b = css.indexOf(END);
  return a === -1 || b === -1 ? null : css.slice(a, b + END.length);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const css = readFileSync(TOKENS, "utf8");
  const generated = renderGenerated();
  const current = currentGenerated(css);
  let next;
  if (current) next = css.replace(current, generated);
  else {
    // Primera generación: antes del bloque de reduced motion (las paletas no lo tocan).
    const anchor = css.indexOf("@media (prefers-reduced-motion");
    next = `${css.slice(0, anchor)}${generated}\n\n${css.slice(anchor)}`;
  }
  writeFileSync(TOKENS, next);
  console.log(`tokens.css: ${readSeeds().length} paletas generadas`);
}
