// E2E de navegación del laboratorio React: en su dominio y dentro del host, escritorio y móvil.
// Requiere el host y el laboratorio React en ejecución.
// Uso: node src/react-lab.mjs  (HOST_URL=http://localhost:3000, REACT_URL=http://localhost:3001 por defecto)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const REACT = process.env.REACT_URL ?? "http://localhost:3001";
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  ✔" : "  ✘"} ${msg}`);
  if (!cond) failures++;
};
const attempt = async (fn) => {
  try {
    await fn();
    return true;
  } catch {
    return false;
  }
};

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport });
  // Visitante que ya respondió «Ahora no» a la invitación del recorrido (el onboarding tiene su
  // propio E2E: react-onboarding.mjs). Sólo en el origen del laboratorio.
  await ctx.addInitScript((origin) => {
    if (location.origin === origin && !localStorage.getItem("portfolio-onboarding:react")) {
      localStorage.setItem("portfolio-onboarding:react", JSON.stringify({ v: 2, completed: [], dismissed: true, paused: {} }));
    }
  }, new URL(REACT).origin);
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return { ctx, page, errors };
}

const overflowX = (target) => target.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const h1 = (target) => target.locator("h1").first().textContent({ timeout: 15_000 });
/** Espera a que el h1 de la nueva página coincida (las demos y vistas se cargan en diferido). */
const heading = (target, text) => attempt(() => target.locator("h1", { hasText: text }).first().waitFor({ timeout: 15_000 }));

for (const [label, viewport] of [
  ["escritorio", { width: 1440, height: 900 }],
  ["móvil", { width: 375, height: 760 }],
]) {
  console.log(`\n# Laboratorio React en su dominio (${label})`);
  const { ctx, page, errors } = await newPage(viewport);
  await page.goto(`${REACT}/`);
  ok((await h1(page)) === "Component Engineering Studio", "el inicio muestra el mapa del laboratorio");
  const mobile = viewport.width < 768;
  ok((await page.evaluate(() => document.activeElement?.tagName)) !== "H1", "la carga inicial no mueve el foco");

  // Navegar por el mapa (barra lateral o panel).
  if (mobile) await page.getByRole("button", { name: /Mapa/ }).click();
  await page.getByRole("navigation", { name: "Mapa del laboratorio" }).locator("visible=true").getByRole("link", { name: /Componentes/ }).first().click();
  ok(await heading(page, "APIs de componentes"), "el mapa lleva a un área");
  ok(page.url().endsWith("#/components"), "la URL refleja el área (#/components)");
  ok(await attempt(() => page.waitForFunction(() => document.activeElement?.matches("h1[data-page-title]"), null, { timeout: 3_000 })), "al navegar, el foco pasa al encabezado de la página");
  await page.getByRole("link", { name: /Popover: portal/ }).first().click();
  ok(await heading(page, /^Popover: portal/), "el área lleva a una demo");
  ok(page.url().endsWith("#/components/popover"), "la URL refleja la demo");
  const crumbs = page.getByRole("navigation", { name: "Ubicación en el laboratorio" }).locator("visible=true");
  ok((await crumbs.textContent())?.includes("Componentes"), "las migas muestran el área");

  // Volver por las migas y con el historial del navegador.
  await crumbs.getByRole("link", { name: "Componentes" }).click();
  ok(await heading(page, "APIs de componentes"), "las migas devuelven al área");
  await page.goBack();
  ok(await heading(page, /^Popover: portal/), "Atrás del navegador vuelve a la demo");

  // Enlace profundo, recarga y ruta inexistente.
  await page.goto(`${REACT}/#/performance/deferred`);
  ok(await heading(page, "Input urgente, lista diferida"), "un enlace profundo abre la demo");
  await page.getByPlaceholder(/Escribe rápido/).fill("form");
  ok(await attempt(() => page.getByText(/^#\d+ · update/).first().waitFor({ timeout: 5_000 })), "el Profiler registra commits sin bucle");
  await page.reload();
  ok(await heading(page, "Input urgente, lista diferida"), "la recarga conserva la ubicación");
  await page.goto(`${REACT}/#/no-existe`);
  ok(await heading(page, "no existe"), "una ruta inexistente muestra su propia vista");

  // Búsqueda con teclado.
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("suspense");
  await page.keyboard.press("Enter");
  ok(await attempt(() => page.waitForURL(/#\/performance\/lazy$/, { timeout: 5_000 })), "Ctrl K → «suspense» → Enter abre la demo de carga diferida");

  ok(!(await overflowX(page)), "sin desbordamiento horizontal");
  ok(errors.length === 0, `sin errores de consola${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
  await ctx.close();
}

for (const [label, viewport] of [
  ["escritorio", { width: 1440, height: 900 }],
  ["móvil", { width: 375, height: 760 }],
]) {
  console.log(`\n# Laboratorio React dentro del host (${label})`);
  const { ctx, page, errors } = await newPage(viewport);
  await page.goto(`${HOST}/lab/react#components/popover`);
  const frame = page.frameLocator('iframe[title*="React"]').first();
  ok(await attempt(() => frame.locator("h1", { hasText: "Popover: portal" }).waitFor({ timeout: 25_000 })), "el host abre la ubicación profunda del hash");
  const hostCrumbs = page.getByRole("navigation", { name: "Ruta de navegación" });
  ok(await attempt(() => hostCrumbs.getByText(/Popover: portal/).waitFor({ timeout: 10_000 })), "las migas del host reflejan la demo");
  ok((await page.locator('[aria-label="Secciones"], [role="tablist"]').filter({ hasText: "Componentes" }).count()) === 0, "el host no duplica la navegación del laboratorio");

  // Navegar dentro del frame actualiza la URL y las migas del host.
  await frame.getByRole("link", { name: "Componentes" }).locator("visible=true").first().click();
  ok(await attempt(() => page.waitForURL(/#components$/, { timeout: 10_000 })), "la URL del host refleja la navegación interna");
  ok(await attempt(() => hostCrumbs.getByText("Componentes").waitFor({ timeout: 10_000 })), "las migas del host se actualizan");

  // Las migas del host devuelven al inicio del laboratorio.
  await hostCrumbs.getByRole("button", { name: /React/ }).first().click();
  ok(await attempt(() => frame.locator("h1", { hasText: "Component Engineering Studio" }).waitFor({ timeout: 10_000 })), "la miga del laboratorio en el host vuelve a su inicio");

  ok(!(await overflowX(page)), "sin desbordamiento horizontal en el host");
  ok(errors.length === 0, `sin errores de consola${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
  await ctx.close();
}

console.log("\n# Menú «Laboratorios» del host");
{
  const { ctx, page, errors } = await newPage({ width: 1440, height: 900 });
  await page.goto(`${HOST}/`);
  const toggle = page.getByRole("navigation", { name: "Principal" }).getByRole("button", { name: "Laboratorios" });
  ok(await attempt(() => toggle.waitFor({ timeout: 15_000 })), "la cabecera agrupa los laboratorios en «Laboratorios»");
  await toggle.focus();
  await page.keyboard.press("Enter");
  ok((await toggle.getAttribute("aria-expanded")) === "true", "Enter lo abre (aria-expanded)");
  const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
  const links = panel.getByRole("link");
  const texts = await links.allInnerTexts();
  for (const [name, tagline] of [["React", "componentes"], ["Angular", "empresarial"], ["Vue", "reactiva"], ["Svelte", "ligeras"]]) {
    ok(texts.some((t) => t.includes(name) && t.toLowerCase().includes(tagline)), `incluye ${name} con su descripción`);
  }
  ok(texts.some((t) => t.includes("Los cuatro laboratorios")), "enlaza a la vista general de los laboratorios");
  await page.keyboard.press("Escape");
  ok((await toggle.getAttribute("aria-expanded")) === "false" && (await page.evaluate(() => document.activeElement?.textContent?.includes("Laboratorios"))), "Escape cierra y devuelve el foco");
  await toggle.click();
  await links.filter({ hasText: "Vue" }).click();
  ok(await attempt(() => page.waitForURL(/\/lab\/vue/, { timeout: 15_000 })), "lleva al laboratorio elegido");
  ok((await toggle.getAttribute("aria-expanded")) === "false", "se cierra al navegar");
  ok(errors.length === 0, `sin errores de consola${errors.length ? ` (${errors.slice(0, 2).join(" | ")})` : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} comprobación(es) fallida(s)` : "\nTodo correcto");
process.exit(failures ? 1 : 0);
