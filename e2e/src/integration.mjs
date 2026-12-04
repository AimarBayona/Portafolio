// E2E de integración host ↔ microfrontend.
// Uso: node src/integration.mjs react angular vue svelte  ·  node src/integration.mjs --home (barrido de overflow 320–1920 px)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const frames = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  ✔" : "  ✘"} ${msg}`);
  if (!cond) failures++;
};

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

  // Navegación host → frame
  await page.getByRole("navigation", { name: /Secciones de/ }).getByRole("button").nth(1).click();
  await page.waitForTimeout(700);
  const active = await page.getByRole("navigation", { name: /Secciones de/ }).locator('[aria-current="true"]').innerText();
  ok(/Casos/i.test(active), `NAVIGATE → ROUTE sincroniza la sección activa (${active})`);
  ok(page.url().endsWith("#cases"), "el host refleja la sección en el hash");

  // Tema host → frame
  await page.getByRole("radio", { name: "Tema oscuro" }).first().click();
  await page.waitForTimeout(500);
  const frameTheme = await frame.locator("html").getAttribute("data-theme");
  ok(frameTheme === "dark", `THEME propagado al frame (${frameTheme})`);
  await page.getByRole("radio", { name: "Tema claro" }).first().click();
  await page.waitForTimeout(400);
  ok((await frame.locator("html").getAttribute("data-theme")) === "light", "tema claro propagado");

  // Recarga con hash → sección inicial
  await page.goto(`${HOST}/lab/${id}#architecture`);
  await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);
  const active2 = await page.getByRole("navigation", { name: /Secciones de/ }).locator('[aria-current="true"]').innerText();
  ok(/Arquitectura/i.test(active2), `deep link #architecture abre la sección (${active2})`);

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
    for (const path of ["/", "/architecture", "/lab", "/cv"]) {
      await page.goto(HOST + path, { waitUntil: "load" });
      const o = await overflow(page);
      if (o > 0) ok(false, `overflow ${o}px en ${path} a ${w}px`);
    }
  }
  ok(true, "barrido de overflow completado (/, /architecture, /lab, /cv × 8 anchos)");
  ok(errors.length === 0, `sin errores de consola${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} comprobaciones fallidas` : "\nTodas las comprobaciones OK");
process.exit(failures ? 1 : 0);
