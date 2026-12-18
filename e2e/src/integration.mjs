// E2E de integración host ↔ microfrontend.
// Uso: node src/integration.mjs react angular vue svelte  ·  node src/integration.mjs --home (barrido de overflow 320–1920 px)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const HOME_PATHS = [
  "/", "/projects", "/projects/integracion-cores", "/projects/portfolio-ecosystem", "/projects/progresar",
  "/engineering", "/engineering/frontend", "/engineering/backend", "/engineering/data", "/engineering/oracle", "/engineering/mongodb",
  "/architecture", "/lab", "/responsive", "/cv",
  "/cockpit", "/lab/monitor", "/lab/integration", "/design-system", "/ai-workflow", "/settings",
];
const frames = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  ✔" : "  ✘"} ${msg}`);
  if (!cond) failures++;
};

/** Abre el selector de tema (Popover API), elige modo y/o paleta y lo cierra con Escape. */
async function setTheme(page, { mode, palette }) {
  await page.getByRole("button", { name: /Cambiar tema/ }).click();
  // Los radios son sr-only dentro de su <label>: se pulsa la etiqueta, como haría el usuario.
  const pick = (name) => page.locator("label", { has: page.getByRole("radio", { name }) }).click();
  if (palette) await pick(palette);
  if (mode) await pick(mode);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

for (const id of frames) {
  console.log(`\n# ${id}`);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(`${HOST}/lab/${id}`, { waitUntil: "load" });
  await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
  ok(true, "handshake FRAME_READY → HOST_READY (estado Conectado)");

  const bus = page.locator("aside ol");
  await page.waitForTimeout(800);
  const busText = await bus.innerText();
  ok(busText.includes("FRAME_READY"), "bus registra FRAME_READY");
  ok(busText.includes("HOST_READY"), "bus registra HOST_READY saliente");
  ok(busText.includes("ROUTE"), "bus registra ROUTE inicial");

  const frame = page.frameLocator("iframe");
  const iframe = page.locator("iframe");
  const h1 = await iframe.evaluate((el) => el.getBoundingClientRect().height);
  ok(h1 > 480, `altura dinámica del iframe aplicada (${Math.round(h1)} px)`);

  // Navegación. Con nav "frame" el laboratorio navega por sí mismo (el host no muestra
  // botones de sección) y el host refleja su ubicación en el hash y en las migas.
  const pills = page.getByRole("navigation", { name: /Secciones de/ });
  const frameNav = (await pills.count()) === 0;
  const crumbs = page.getByRole("navigation", { name: "Ruta de navegación" });
  if (frameNav) {
    const link = frame.getByRole("navigation", { name: "Mapa del laboratorio" }).locator("visible=true").getByRole("link").nth(1);
    const target = (await link.innerText()).split("\n")[0].trim();
    await link.click();
    await page.waitForTimeout(700);
    ok((await crumbs.innerText()).includes(target), `ROUTE con migas: el host muestra la ubicación del frame (${target})`);
  } else {
    const second = pills.getByRole("button").nth(1);
    const target = (await second.innerText()).trim();
    await second.click();
    await page.waitForTimeout(700);
    const active = (await pills.locator('[aria-current="true"]').innerText()).trim();
    ok(active === target, `NAVIGATE → ROUTE sincroniza la sección activa (${active})`);
  }
  const hash = new URL(page.url()).hash;
  ok(hash.length > 1 && hash !== "#overview", `el host refleja la sección en el hash (${hash})`);

  // Tema host → frame (modo y paleta, desde el selector de la cabecera)
  await setTheme(page, { mode: "Tema oscuro" });
  const frameTheme = await frame.locator("html").getAttribute("data-theme");
  ok(frameTheme === "dark", `THEME propagado al frame (${frameTheme})`);
  await setTheme(page, { mode: "Tema claro", palette: /Classic Forest/ });
  ok((await frame.locator("html").getAttribute("data-theme")) === "light", "tema claro propagado");
  const framePalette = await frame.locator("html").getAttribute("data-palette");
  ok(framePalette === "forest", `paleta propagada al frame (${framePalette})`);
  await setTheme(page, { palette: /Ivory/ });
  ok((await frame.locator("html").getAttribute("data-palette")) === "ivory", "paleta por defecto restaurada en el frame");

  // Recarga con hash → sección inicial
  await page.goto(`${HOST}/lab/${id}#architecture`);
  await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);
  const active2 = frameNav
    ? await crumbs.innerText()
    : await page.getByRole("navigation", { name: /Secciones de/ }).locator('[aria-current="true"]').innerText();
  ok(/Arquitectura/i.test(active2), `deep link #architecture abre la sección (${active2.replace(/\s+/g, " ").trim()})`);

  for (const w of [320, 375, 768]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.waitForTimeout(400);
    const o = await overflow(page);
    ok(o <= 0, `sin overflow horizontal a ${w}px (host) (${o})`);
    const fo = await frame.locator("body").evaluate((b) => b.scrollWidth - b.clientWidth);
    ok(fo <= 0, `sin overflow horizontal a ${w}px (frame) (${fo})`);
  }

  ok(errors.length === 0, `sin errores de consola${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await ctx.close();
}

if (process.argv.includes("--home") || process.argv.length === 2) {
  console.log("\n# home");
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  for (const w of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const path of HOME_PATHS) {
      await page.goto(HOST + path, { waitUntil: "load" });
      const o = await overflow(page);
      if (o > 0) ok(false, `overflow ${o}px en ${path} a ${w}px`);
    }
  }
  ok(true, `barrido de overflow completado (${HOME_PATHS.length} rutas × 8 anchos)`);
  ok(errors.length === 0, `sin errores de consola${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} comprobaciones fallidas` : "\nTodas las comprobaciones OK");
process.exit(failures ? 1 : 0);
