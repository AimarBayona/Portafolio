// Auditoría axe-core (WCAG 2.2 A/AA) del host y de cada microfrontend, en las tres paletas × modo claro y oscuro.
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
// ONLY=react,vue limita los microfrontends; SKIP_HOST=1 omite las rutas del host.
const ONLY = process.env.ONLY?.split(",");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let total = 0;

async function audit(page, label) {
  // El contraste se mide en estado estable: se espera a que acaben las transiciones CSS en curso
  // (p. ej. el botón de sección que se activa al llegar ROUTE). Las animaciones infinitas no cuentan.
  // Se mide el estado final: transiciones y animaciones finitas (p. ej. la entrada de una fila del bus) terminadas.
  // Las infinitas (esqueletos, indicadores) no terminan nunca y no alteran el color del texto.
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity), null, { timeout: 5000 })
    .catch(() => {});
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

/** React: estados que no son rutas (recorrido activo, centro de recorridos, configuración, editor). */
async function auditReactOverlays(page, url, palette) {
  const fresh = async () => {
    await page.goto(`${url}/`, { waitUntil: "load" });
    await page.waitForTimeout(800);
    await page.evaluate((p) => (document.documentElement.dataset.palette = p), palette);
  };
  await fresh();
  await page.getByTestId("tour-invite").getByRole("button", { name: /Empezar recorrido/ }).click();
  await page.waitForTimeout(900);
  await audit(page, "react · recorrido activo (paso 1)");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Ayuda/ }).click();
  await page.getByRole("button", { name: /Todos los recorridos/ }).click();
  await page.waitForTimeout(500);
  await audit(page, "react · centro de recorridos");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Configuración" }).click();
  await page.waitForTimeout(500);
  await audit(page, "react · configuración");
  await page.getByRole("button", { name: /Abrir el editor/ }).click();
  await page.locator("pf-tour-editor").waitFor();
  await page.waitForTimeout(800);
  await audit(page, "react · editor del onboarding");
  await page.keyboard.press("Escape");
  await page.evaluate(() => localStorage.clear());
}

const HOST_PATHS = [
  "/", "/projects", "/projects/integracion-cores", "/projects/portfolio-ecosystem",
  "/engineering", "/engineering/frontend", "/engineering/backend", "/engineering/data", "/engineering/oracle", "/engineering/mongodb",
  "/architecture", "/lab", "/responsive", "/cv", "/lab/react",
  "/cockpit", "/lab/monitor", "/lab/integration", "/design-system", "/ai-workflow", "/settings",
];
// Las 8 predefinidas. La personalizada se verifica con el test de propiedades de contracts (300 semillas).
const PALETTES = (process.env.PALETTES ?? "ivory,forest,eclipse,nordic,terracotta,lime,sakura,ocean").split(",");

for (const palette of PALETTES) for (const theme of ["light", "dark"]) {
  console.log(`\n# paleta ${palette} · tema ${theme}`);
  const ctx = await browser.newContext({ colorScheme: theme, viewport: { width: 1280, height: 900 } });
  // La paleta persistida se lee antes del primer pintado (script de tema del host).
  await ctx.addInitScript((p) => localStorage.setItem("portfolio-palette", p), palette);
  const page = await ctx.newPage();
  for (const path of process.env.SKIP_HOST ? [] : HOST_PATHS) {
    await page.goto(HOST + path, { waitUntil: "load" });
    // Páginas con un microfrontend: se mide tras el handshake (sus mensajes entran animados en el inspector).
    if (/^\/lab\/(react|angular|vue|svelte)$/.test(path)) {
      await page.getByRole("status").filter({ hasText: "Conectado" }).first().waitFor({ timeout: 20_000 }).catch(() => {});
    }
    await page.waitForTimeout(600);
    await audit(page, `host ${path}`);
  }
  // Cada microfrontend en standalone (mismo documento que se incrusta), en todas las secciones que declara.
  for (const [id, url] of Object.entries(FRAMES)) {
    if (ONLY && !ONLY.includes(id)) continue;
    await page.goto(`${url}/`, { waitUntil: "load" });
    const count = await page.getByRole("navigation", { name: "Secciones" }).getByRole("button").count();
    // Laboratorios con navegación propia por hash (#/área/demo): se audita cada ubicación del mapa.
    if (count === 0) {
      await page.waitForTimeout(800);
      const routes = [...new Set(await page.locator('a[href^="#/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href"))))];
      if (routes.length > 1) {
        for (const route of routes) {
          await page.goto(`${url}/${route}`, { waitUntil: "load" });
          await page.waitForTimeout(1200);
          await page.evaluate((p) => (document.documentElement.dataset.palette = p), palette);
          await audit(page, `${id} · ${route}`);
        }
        if (id === "react") await auditReactOverlays(page, url, palette);
        continue;
      }
    }
    for (let i = 0; i < Math.max(count, 1); i++) {
      await page.goto(`${url}/`, { waitUntil: "load" });
      await page.waitForTimeout(800);
      // En standalone el frame no recibe paleta del host: se aplica igual que haría HOST_READY.
      await page.evaluate((p) => (document.documentElement.dataset.palette = p), palette);
      let label = "inicial";
      if (i > 0) {
        const button = page.getByRole("navigation", { name: "Secciones" }).getByRole("button").nth(i);
        label = (await button.innerText()).trim();
        await button.click();
        await page.waitForTimeout(1200);
      }
      await audit(page, `${id} · ${label}`);
    }
  }
  await ctx.close();
}

await browser.close();
console.log(total ? `\n${total} tipos de violación` : "\nSin violaciones WCAG A/AA detectadas por axe");
process.exit(total ? 1 : 0);
