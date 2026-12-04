// Auditoría axe-core (WCAG 2.2 A/AA) del host y de cada microfrontend, en tema claro y oscuro.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const FRAMES = {
  react: process.env.NEXT_PUBLIC_FRAME_URL_REACT ?? "http://localhost:3001",
  vue: process.env.NEXT_PUBLIC_FRAME_URL_VUE ?? "http://localhost:3002",
  svelte: process.env.NEXT_PUBLIC_FRAME_URL_SVELTE ?? "http://localhost:3003",
  angular: process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR ?? "http://localhost:3004",
};
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let total = 0;

async function audit(page, label) {
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async (tags) => {
    // eslint-disable-next-line no-undef
    const r = await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " :: " + (n.failureSummary ?? "").split("\n")[1]) }));
  }, TAGS);
  total += res.length;
  console.log(`${res.length ? "  ✘" : "  ✔"} ${label}${res.length ? "" : " — 0 violaciones"}`);
  for (const v of res) {
    console.log(`     [${v.impact}] ${v.id}: ${v.help}`);
    for (const n of v.nodes) console.log(`        ${n}`);
  }
}

for (const theme of ["light", "dark"]) {
  console.log(`\n# tema ${theme}`);
  const ctx = await browser.newContext({ colorScheme: theme, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  for (const path of ["/", "/architecture", "/lab", "/cv", "/lab/react"]) {
    await page.goto(HOST + path, { waitUntil: "load" });
    await page.waitForTimeout(600);
    await audit(page, `host ${path}`);
  }
  // Cada microfrontend en standalone (mismo documento que se incrusta), en sus tres secciones.
  for (const [id, url] of Object.entries(FRAMES)) {
    for (const section of ["overview", "cases", "architecture"]) {
      await page.goto(`${url}/`, { waitUntil: "load" });
      await page.waitForTimeout(800);
      if (section !== "overview") {
        await page.getByRole("navigation", { name: "Secciones" }).getByText(section === "cases" ? "Casos técnicos" : "Arquitectura", { exact: true }).click();
        await page.waitForTimeout(1200);
      }
      await audit(page, `${id} · ${section}`);
    }
  }
  await ctx.close();
}

await browser.close();
console.log(total ? `\n${total} tipos de violación` : "\nSin violaciones WCAG A/AA detectadas por axe");
process.exit(total ? 1 : 0);
