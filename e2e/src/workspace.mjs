// E2E del Experience Engine (/workspace) y de los recorridos guiados.
// Requiere el host y, al menos, los microfrontends React, Vue y Svelte en ejecución.
// Uso: node src/workspace.mjs  (HOST_URL=http://localhost:3000 por defecto)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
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

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return { ctx, page, errors };
}

const status = (page, label) => page.getByRole("status").filter({ hasText: `${label} · Conectado` });
const frameTheme = (page, title) => page.frameLocator(`iframe[title="${title} en el Workspace"]`).locator("html").getAttribute("data-theme");

console.log("\n# Workspace: pestañas, historial y barra de direcciones");
{
  const { ctx, page, errors } = await newPage();
  await page.goto(`${HOST}/workspace`);
  ok(await attempt(() => page.locator("#workspace-dock").waitFor({ timeout: 10_000 })), "el lanzador del Workspace es visible");
  await page.getByRole("group", { name: "Abrir aplicación en el panel activo" }).getByRole("button", { name: "React" }).click();
  ok(await attempt(() => status(page, "React").waitFor({ timeout: 20_000 })), "React completa el handshake dentro del Workspace");

  const addr = page.getByLabel("Dirección").first();
  await addr.fill("react#forms");
  await addr.press("Enter");
  ok(await attempt(() => page.getByRole("navigation", { name: "Pestañas abiertas" }).getByText("#forms").waitFor({ timeout: 10_000 })), "la barra de direcciones navega a una sección (ROUTE → historial)");
  await addr.fill("react#state");
  await addr.press("Enter");
  await page.getByRole("navigation", { name: "Pestañas abiertas" }).getByText("#state").waitFor({ timeout: 10_000 });
  await page.getByRole("button", { name: "Atrás" }).click();
  ok(await attempt(() => page.getByRole("navigation", { name: "Pestañas abiertas" }).getByText("#forms").waitFor({ timeout: 10_000 })), "Atrás vuelve a la sección anterior");
  await page.getByRole("button", { name: "Adelante" }).click();
  ok(await attempt(() => page.getByRole("navigation", { name: "Pestañas abiertas" }).getByText("#state").waitFor({ timeout: 10_000 })), "Adelante recupera la sección siguiente");

  await addr.fill("github.com");
  await addr.press("Enter");
  ok(await page.getByRole("link", { name: "Abrir github.com" }).isVisible(), "un dominio no autorizado se ofrece para abrir fuera, sin incrustarlo");
  ok((await page.locator("iframe").count()) === 1, "no se crea un iframe para el dominio externo");

  console.log("\n# Pantalla dividida, comparación, inspector y preferencias por app");
  await page.getByRole("radio", { name: "Dividida" }).click();
  await page.getByText("Panel vacío").waitFor();
  await page.locator("div", { hasText: /^Panel vacío/ }).getByRole("button", { name: "Vue" }).first().click();
  ok(await attempt(() => status(page, "Vue").waitFor({ timeout: 20_000 })), "Vue se conecta en el segundo panel");
  ok(await page.getByRole("heading", { name: "Comparar laboratorios visibles" }).isVisible(), "aparece la comparación de los laboratorios visibles");

  await page.getByRole("button", { name: "Inspector" }).click();
  const inspector = page.getByRole("region", { name: "Architecture Inspector" }).or(page.locator("section[aria-labelledby=inspector-t]"));
  ok((await inspector.locator("dl").count()) === 2, "el inspector lista las dos apps montadas");
  ok((await inspector.getByText("connected").count()) === 2, "el inspector refleja el estado real del handshake");

  await page.getByRole("button", { name: "Preferencias" }).click();
  const prefs = page.locator("section", { has: page.getByRole("heading", { name: "Preferencias por aplicación" }) });
  await prefs.getByRole("radio", { name: /^Vue/ }).click();
  await prefs.getByLabel("Modo").selectOption("dark");
  await page.waitForTimeout(800);
  ok((await frameTheme(page, "Vue")) === "dark", "Vue recibe su modo propio (oscuro) por THEME");
  ok((await frameTheme(page, "React")) !== "dark", "React conserva el modo global");
  ok((await page.locator("html").getAttribute("data-theme")) !== "dark", "el host no cambia: la preferencia es sólo de la app");

  await page.reload();
  ok(await attempt(() => status(page, "Vue").waitFor({ timeout: 20_000 })), "la sesión (pestañas y distribución) persiste tras recargar");
  await page.waitForTimeout(800);
  ok((await frameTheme(page, "Vue")) === "dark", "la preferencia de Vue persiste tras recargar");

  await page.getByRole("button", { name: "Preferencias" }).click();
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const exported = await page.getByLabel("JSON de configuración").inputValue();
  ok(exported.includes('"vue"') && exported.includes('"dark"'), "la exportación JSON contiene las preferencias por app");
  await page.getByLabel("JSON de configuración").fill('{"v":1,"apps":{"vue":{"theme":"neon"}}}');
  await page.getByRole("button", { name: "Importar JSON" }).click();
  ok(await page.getByRole("alert").filter({ hasText: "light o dark" }).isVisible(), "la importación rechaza valores no admitidos con un motivo legible");

  await page.getByRole("radio", { name: "Cuadrícula" }).click();
  ok((await page.getByText("Panel vacío").count()) === 2, "la cuadrícula ofrece cuatro paneles (dos vacíos)");
  await page.getByRole("radio", { name: "Flotante" }).click();
  ok((await page.locator("iframe").count()) === 2, "imagen en imagen: principal y flotante");

  ok(errors.length === 0, `sin errores de consola${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
  await ctx.close();
}

console.log("\n# Enlace compartible y apertura desde el laboratorio");
{
  const { ctx, page } = await newPage();
  const xp = Buffer.from(
    JSON.stringify({ apps: { svelte: { theme: "dark" } }, workspace: { layout: "single", device: "mobile", zoom: 90, tabs: [{ id: "t1", app: "svelte", history: [], index: -1 }], panes: ["t1"], focus: 0, seq: 1 } }),
  ).toString("base64url");
  await page.goto(`${HOST}/workspace?xp=${xp}`);
  await page.getByRole("button", { name: "Aplicar" }).click();
  ok(await attempt(() => status(page, "Svelte").waitFor({ timeout: 20_000 })), "el enlace compartido abre Svelte");
  ok(await page.getByText("Móvil · 390px · 90%").isVisible(), "el enlace aplica dispositivo y zoom");
  ok(!page.url().includes("xp="), "el parámetro se retira de la URL tras aplicarlo");
  await page.goto(`${HOST}/workspace?xp=AAAA`);
  // El aviso se muestra tras hidratar la página: se espera (antes se comprobaba en el instante de la carga).
  ok(await attempt(() => page.getByRole("alert").filter({ hasText: "no contiene una configuración válida" }).waitFor({ timeout: 5_000 })), "un enlace inválido se ignora con aviso");

  await page.goto(`${HOST}/lab/react`);
  await page.getByRole("link", { name: /Abrir en Workspace/ }).click();
  ok(await attempt(() => status(page, "React").waitFor({ timeout: 20_000 })), "«Abrir en Workspace» desde /lab/react abre React");
  await ctx.close();
}

console.log("\n# Móvil (375 px)");
{
  const { ctx, page } = await newPage({ width: 375, height: 812 });
  await page.goto(`${HOST}/workspace`);
  await page.getByRole("group", { name: "Abrir aplicación en el panel activo" }).getByRole("button", { name: "React" }).click();
  await status(page, "React").waitFor({ timeout: 20_000 });
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(over <= 0, `sin desbordamiento horizontal a 375 px (${over}px)`);
  await ctx.close();
}

console.log("\n# Recorridos guiados");
{
  const { ctx, page, errors } = await newPage();
  await page.goto(`${HOST}/`);
  const invite = page.getByRole("complementary", { name: "Explora a tu manera" });
  ok(await attempt(() => invite.waitFor({ timeout: 10_000 })), "la invitación aparece en la primera visita, sin bloquear la página");
  await invite.getByRole("button", { name: /Soy reclutador/ }).click();
  const dialog = page.getByRole("dialog");
  ok((await dialog.textContent())?.includes("paso 1 de 5"), "el recorrido de reclutador empieza en el paso 1 de 5");
  await dialog.getByRole("button", { name: "Siguiente" }).click();
  ok(await dialog.getByRole("heading", { name: "Experiencia" }).isVisible(), "avanza al paso «Experiencia»");
  await dialog.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForURL(`${HOST}/projects`);
  ok(true, "el paso «Proyectos» navega a /projects");
  await page.keyboard.press("Escape");
  ok((await page.getByRole("dialog").count()) === 0, "Escape sale del recorrido");
  await page.goto(`${HOST}/`);
  await page.waitForTimeout(800);
  ok((await invite.count()) === 0, "la invitación no vuelve a aparecer sola");
  await page.goto(`${HOST}/?recorridos`);
  ok(await attempt(() => invite.waitFor({ timeout: 10_000 })), "«Recorridos guiados» (?recorridos) la vuelve a mostrar");
  ok(errors.length === 0, `sin errores de consola${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} comprobación(es) fallida(s)` : "\nTodo correcto");
process.exit(failures ? 1 : 0);
