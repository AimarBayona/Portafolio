#!/usr/bin/env node
/**
 * Ejecuta las comprobaciones de calidad del monorepo y escribe el resultado real en
 * docs/testing/quality-report.json, que el Quality Center del Cockpit lee en build.
 *
 *   pnpm quality
 *
 * Cada comprobación registra comando, estado (código de salida), duración y un resumen
 * extraído de su salida. Nada se marca como superado si no se ha ejecutado aquí. Las
 * pruebas E2E (necesitan el ecosistema en marcha y Chrome) no se incluyen: ver docs/TESTING.md.
 */
import { spawnSync, execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CHECKS = [
  { id: "contracts-test", label: "Contratos (unit + contract)", command: "pnpm --filter @portfolio/contracts test", summary: /Tests\s+(.+)/ },
  { id: "content-test", label: "Modelo de contenido", command: "pnpm --filter @portfolio/content test", summary: /Tests\s+(.+)/ },
  { id: "tokens-test", label: "Contraste de paletas (WCAG AA)", command: "pnpm --filter @portfolio/design-tokens test", summary: /ℹ pass (\d+)/ },
  { id: "react-test", label: "React (vitest + Testing Library)", command: "pnpm --filter @portfolio/react test", summary: /Tests\s+(.+)/ },
  { id: "angular-test", label: "Angular (vitest)", command: "pnpm --filter @portfolio/angular test", summary: /Tests\s+(.+)/ },
  { id: "vue-test", label: "Vue (vitest)", command: "pnpm --filter @portfolio/vue test", summary: /Tests\s+(.+)/ },
  { id: "svelte-test", label: "Svelte (vitest)", command: "pnpm --filter @portfolio/svelte test", summary: /Tests\s+(.+)/ },
  { id: "lint", label: "Lint y tipos (los cinco frameworks y paquetes)", command: "pnpm lint", summary: /Tasks:\s+(.+)/ },
];

const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");

const checks = [];
for (const c of CHECKS) {
  const started = Date.now();
  process.stdout.write(`▸ ${c.label} … `);
  const r = spawnSync(c.command, { cwd: root, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const out = strip(`${r.stdout ?? ""}\n${r.stderr ?? ""}`);
  const match = out.match(c.summary);
  const status = r.status === 0 ? "passed" : "failed";
  checks.push({
    id: c.id,
    label: c.label,
    command: c.command,
    status,
    durationMs: Date.now() - started,
    summary: match ? match[1].trim().replace(/\s+/g, " ") + (c.id === "tokens-test" ? " pruebas superadas" : "") : status === "passed" ? "código de salida 0" : `código de salida ${r.status}`,
  });
  console.log(status === "passed" ? "ok" : "FALLO");
}

let commit = null;
try {
  commit = execSync("git rev-parse --short HEAD", { cwd: root, encoding: "utf8" }).trim();
} catch {
  /* sin git */
}

const report = { generatedAt: new Date().toISOString(), commit, node: process.version, checks };
mkdirSync(path.join(root, "docs", "testing"), { recursive: true });
writeFileSync(path.join(root, "docs", "testing", "quality-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(`\nInforme: docs/testing/quality-report.json (${checks.filter((c) => c.status === "passed").length}/${checks.length} superadas)`);
process.exitCode = checks.every((c) => c.status === "passed") ? 0 : 1;
