import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Hechos del repositorio leídos en build (la página es estática): los package.json reales
 * del monorepo y el último informe de calidad generado por `pnpm quality`. Si el build no
 * tiene acceso al monorepo completo, se devuelve `null` y la interfaz lo dice: no hay datos
 * de respaldo inventados.
 */

const ROOT = path.resolve(process.cwd(), "..", "..");

export type PackageFact = {
  name: string;
  dir: string;
  kind: "app" | "package" | "tooling";
  /** Dependencias internas (@portfolio/*). */
  internal: string[];
  /** Frameworks y librerías principales con su rango declarado. */
  main: { name: string; version: string }[];
  scripts: string[];
};

const WORKSPACES: { dir: string; kind: PackageFact["kind"] }[] = [
  { dir: "apps/core", kind: "app" },
  { dir: "apps/React", kind: "app" },
  { dir: "apps/Angular", kind: "app" },
  { dir: "apps/vue", kind: "app" },
  { dir: "apps/svelte", kind: "app" },
  { dir: "packages/contracts", kind: "package" },
  { dir: "packages/content", kind: "package" },
  { dir: "packages/design-tokens", kind: "package" },
  { dir: "e2e", kind: "tooling" },
];

const MAIN = ["next", "react", "@angular/core", "vue", "svelte", "vite", "tailwindcss", "bootstrap", "rxjs", "pinia", "vitest", "typescript", "playwright-core", "@axe-core/playwright", "axe-core"];

export async function readPackages(): Promise<PackageFact[] | null> {
  "use cache";
  try {
    return await Promise.all(
      WORKSPACES.map(async ({ dir, kind }) => {
        const pkg = JSON.parse(await readFile(path.join(ROOT, dir, "package.json"), "utf8")) as {
          name: string;
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
          scripts?: Record<string, string>;
        };
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        return {
          name: pkg.name,
          dir,
          kind,
          internal: Object.keys(deps).filter((d) => d.startsWith("@portfolio/")),
          main: MAIN.filter((m) => deps[m]).map((m) => ({ name: m, version: deps[m]! })),
          scripts: Object.keys(pkg.scripts ?? {}),
        };
      }),
    );
  } catch {
    return null;
  }
}

export type QualityCheck = { id: string; label: string; command: string; status: "passed" | "failed"; durationMs: number; summary: string };
export type QualityReport = { generatedAt: string; commit: string | null; node: string; checks: QualityCheck[] };

export async function readQualityReport(): Promise<QualityReport | null> {
  "use cache";
  try {
    return JSON.parse(await readFile(path.join(ROOT, "docs", "testing", "quality-report.json"), "utf8")) as QualityReport;
  } catch {
    return null;
  }
}

export type TokenFact = { name: string; group: string; tailwind: string[]; bootstrap: string[] };

const GROUPS: [RegExp, string][] = [
  [/^--color-evidence|^--color-brand|^--brand-/, "Marca y evidencia"],
  [/^--color-/, "Color semántico"],
  [/^--(font|text|leading|tracking|weight)-/, "Tipografía"],
  [/^--space-|^--container-/, "Espaciado"],
  [/^--radius-/, "Radios"],
  [/^--shadow-|^--state-|^--focus-/, "Elevación y estados"],
  [/^--motion-/, "Movimiento"],
  [/^--bp-/, "Breakpoints"],
  [/^--z-/, "Capas (z-index)"],
];

/**
 * Tokens declarados en el bloque base de tokens.css y su proyección real a Tailwind
 * (tailwind-theme.css) y a Bootstrap (bootstrap-bridge.css), extraída de esos archivos.
 */
export async function readTokenFacts(): Promise<TokenFact[] | null> {
  "use cache";
  try {
    const dir = path.join(ROOT, "packages", "design-tokens", "src");
    const [tokens, tw, bs] = await Promise.all(["tokens.css", "tailwind-theme.css", "bootstrap-bridge.css"].map((f) => readFile(path.join(dir, f), "utf8")));
    const base = tokens!.slice(tokens!.indexOf(":root {"), tokens!.indexOf("\n}", tokens!.indexOf(":root {")));
    const names = [...new Set([...base.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]!))].filter((n) => !n.endsWith("-rgb"));
    const bridge = (css: string) => {
      const map = new Map<string, string[]>();
      for (const m of css.matchAll(/(--[a-z0-9-]+):\s*var\((--[a-z0-9-]+)\)/g)) map.set(m[2]!, [...(map.get(m[2]!) ?? []), m[1]!]);
      return map;
    };
    const twMap = bridge(tw!);
    const bsMap = bridge(bs!);
    return names.map((name) => ({
      name,
      group: GROUPS.find(([re]) => re.test(name))?.[1] ?? "Otros",
      // `--color-foreground` en @theme genera bg-foreground, text-foreground…; se muestra el nombre de la utilidad.
      tailwind: (twMap.get(name) ?? []).map((t) => t.replace(/^--(color|radius|shadow|font|text|ease)-/, "$1-").replace(/^color-/, "")),
      bootstrap: bsMap.get(name) ?? [],
    }));
  } catch {
    return null;
  }
}
