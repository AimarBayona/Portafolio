// Escenarios funcionales del laboratorio Vue embebido en el host.
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (c, m) => (console.log(`${c ? "  ✔" : "  ✘"} ${m}`), c || failures++);

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${HOST}/lab/vue#cases`);
await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
const f = page.frameLocator("iframe");

// 1. Formulario por esquema
await f.getByRole("tab", { name: "Formulario por esquema" }).waitFor();
await f.getByRole("button", { name: "Descartar borrador" }).click();
await f.getByRole("button", { name: "Validar y generar payload" }).click();
ok((await f.locator('[aria-invalid="true"]').count()) >= 3, "envío vacío marca campos inválidos (aria-invalid)");
ok(!(await f.getByLabel("Sistema a integrar").isVisible().catch(() => false)), "campo condicional oculto inicialmente");
await f.getByLabel("Nombre").fill("Ana Prueba");
await f.getByLabel("Correo").fill("ana@example.com");
await f.getByLabel("Tipo de solicitud").selectOption("integration");
await f.getByLabel("Sistema a integrar").waitFor();
ok(true, "campo condicional aparece al elegir «Integración»");
await f.getByLabel("Sistema a integrar").fill("Inventario Orión");
await f.getByRole("button", { name: "Validar y generar payload" }).click();
const payload = await f.getByLabel("Vista previa del payload").innerText();
ok(payload.includes('"system": "Inventario Orión"') && payload.includes('"kind": "integration"'), "payload derivado incluye campos visibles");
await page.waitForTimeout(500);
ok((await page.locator("aside ol").innerText()).includes("schema-form-submit"), "INTERACTION schema-form-submit en el bus del host");
await page.reload();
await page.getByRole("status").filter({ hasText: "Conectado" }).waitFor({ timeout: 30000 });
await f.getByLabel("Nombre").waitFor();
ok((await f.getByLabel("Nombre").inputValue()) === "Ana Prueba", "borrador persistido tras recargar (useLocalStorage)");

// 2. Componentes asíncronos
await f.getByRole("tab", { name: "Componentes asíncronos" }).click();
await f.getByRole("button", { name: "Cargar panel" }).click();
ok(await f.getByRole("status", { name: "Cargando panel" }).isVisible(), "estado de carga visible");
await f.getByText("Peticiones/min").waitFor({ timeout: 5000 });
ok(true, "panel asíncrono cargado");
await f.getByRole("button", { name: "Simular fallo de render" }).click();
await f.getByText("El panel falló de forma aislada.").waitFor({ timeout: 5000 });
ok(true, "fallo de render capturado por ErrorBoundary");
await page.waitForTimeout(500);
ok((await page.locator("aside ol").innerText()).includes("FRAME_ERROR"), "FRAME_ERROR registrado en el bus del host");
await f.getByRole("button", { name: "Simular fallo de carga" }).click();
await f.getByText("No se pudo descargar el chunk").waitFor({ timeout: 5000 });
ok(true, "fallo de carga capturado por ErrorBoundary");
await f.getByRole("button", { name: "Reintentar" }).click();
await f.getByText("Peticiones/min").waitFor({ timeout: 5000 });
ok(true, "reintento recupera el panel");
ok((await page.getByRole("status").filter({ hasText: "Conectado" }).count()) === 1, "el host sigue conectado (error no fatal)");

// 3. Reactividad medida
await f.getByRole("tab", { name: "Reactividad medida" }).click();
for (const s of ["shallowRef + triggerRef", "ref profundo"]) {
  await f.getByLabel(s).check();
  await f.getByRole("button", { name: /Medir con/ }).click();
  await f.getByRole("button", { name: /Medir con/ }).waitFor({ timeout: 30000 });
}
const table = await f.locator("tbody").innerText();
console.log(table.replace(/\n/g, " | "));
ok((table.match(/ms/g) ?? []).length === 4, "dos mediciones reales registradas");

ok(errors.length === 0, `sin errores no capturados en el host (${errors.join("; ")})`);
await browser.close();
console.log(failures ? `\n${failures} fallos` : "\nTodos los escenarios OK");
process.exit(failures ? 1 : 0);
