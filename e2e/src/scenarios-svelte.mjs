// Escenarios funcionales del laboratorio Svelte embebido en el host.
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (c, m) => (console.log(`${c ? "  ✔" : "  ✘"} ${m}`), c || failures++);

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${HOST}/lab/svelte#cases`);
await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
const f = page.frameLocator("iframe");
const bus = () => page.locator("aside ol").innerText();

// 1. Lista virtualizada
await f.getByRole("region", { name: "Lista virtualizada de compilaciones" }).waitFor();
const domRows = Number(await f.getByTestId("dom-rows").innerText());
const liCount = await f.locator('[aria-label="Lista virtualizada de compilaciones"] li').count();
ok(domRows < 40 && liCount === domRows, `10 000 filas con ${liCount} nodos en el DOM`);
await f.getByRole("region", { name: "Lista virtualizada de compilaciones" }).evaluate((el) => (el.scrollTop = 44 * 5000));
await page.waitForTimeout(300);
const firstVisible = await f.locator('[aria-label="Lista virtualizada de compilaciones"] li').first().getAttribute("aria-posinset");
ok(Number(firstVisible) > 4900, `scroll a la fila ~5000 monta la ventana correcta (posinset ${firstVisible})`);
await page.waitForTimeout(400);
ok((await bus()).includes("virtual-list-scroll"), "INTERACTION virtual-list-scroll en el bus");
await f.getByLabel("Buscar por código o proyecto").fill("BLD-00042");
await page.waitForTimeout(200);
ok((await f.locator('[aria-label="Lista virtualizada de compilaciones"] li').count()) === 1, "filtro por código devuelve una fila");
await f.getByLabel("Buscar por código o proyecto").fill("");
await f.getByLabel("Estado").selectOption("fallida");
await page.waitForTimeout(200);
const statuses = await f.locator('[aria-label="Lista virtualizada de compilaciones"] li span.rounded-full').allInnerTexts();
ok(statuses.length > 0 && statuses.every((s) => s === "fallida"), "filtro por estado coherente");

// 2. Transiciones
await f.getByRole("tab", { name: "Transiciones con propósito" }).click();
const list = f.getByRole("list", { name: "Backlog priorizado" });
await list.waitFor();
const before = await list.locator("li p.font-medium").allInnerTexts();
await f.getByRole("button", { name: "Impacto", exact: true }).click();
await page.waitForTimeout(500);
const after = await list.locator("li p.font-medium").allInnerTexts();
ok(before.join() !== after.join() && after.length === before.length, "reordenamiento por criterio");
await f.getByLabel("Nuevo elemento del backlog").fill("Elemento E2E");
await f.getByRole("button", { name: "Añadir" }).click();
await page.waitForTimeout(400);
ok((await list.locator("li").count()) === before.length + 1, "alta de elemento");
await f.getByRole("button", { name: "Eliminar Elemento E2E" }).click();
await page.waitForTimeout(500);
ok((await list.locator("li").count()) === before.length, "baja de elemento (transición out completada)");

// 3. Carga diferida + boundary
await f.getByRole("tab", { name: "Carga diferida y errores" }).click();
await f.getByRole("button", { name: "Cargar gráfico" }).click();
ok(await f.getByRole("status", { name: "Cargando gráfico" }).isVisible(), "estado de carga visible");
await f.getByRole("img", { name: /Latencia sintética/ }).waitFor({ timeout: 5000 });
ok(true, "chunk del gráfico cargado y renderizado");
await f.getByRole("button", { name: "Simular fallo de render" }).click();
await f.getByText("El gráfico falló de forma aislada.").waitFor({ timeout: 5000 });
ok(true, "svelte:boundary captura el fallo de render");
await page.waitForTimeout(400);
ok((await bus()).includes("FRAME_ERROR"), "FRAME_ERROR registrado en el bus del host");
await f.getByRole("button", { name: "Simular fallo de carga" }).click();
await f.getByText("No se pudo descargar el chunk").waitFor({ timeout: 5000 });
ok(true, "fallo de carga gestionado por {:catch}");
await f.getByRole("button", { name: "Reintentar" }).click();
await f.getByRole("img", { name: /Latencia sintética/ }).waitFor({ timeout: 5000 });
ok(true, "reintento recupera el gráfico");
ok((await page.getByRole("status").filter({ hasText: "Conectado" }).count()) === 1, "el host sigue conectado");

// 4. Reduced motion: las transiciones JS deben completarse de inmediato
const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 800 } });
const p2 = await ctx.newPage();
await p2.goto(`${HOST}/lab/svelte#cases`);
await p2.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
const f2 = p2.frameLocator("iframe");
await f2.getByRole("tab", { name: "Transiciones con propósito" }).click();
await f2.getByRole("button", { name: /Eliminar Contrato/ }).click();
await p2.waitForTimeout(30);
ok((await f2.getByRole("list", { name: "Backlog priorizado" }).locator("li").count()) === 5, "con reduced motion la baja es inmediata");
ok((await p2.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, "sin overflow a 390px en casos");

ok(errors.length === 0, `sin errores no capturados en el host (${errors.join("; ")})`);
await browser.close();
console.log(failures ? `\n${failures} fallos` : "\nTodos los escenarios OK");
process.exit(failures ? 1 : 0);
