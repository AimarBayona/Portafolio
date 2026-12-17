// E2E de ATLAS en navegador real contra la API y PostgreSQL: los tres roles, formulario dinámico,
// autoguardado y recuperación, persistencia tras recargar, asignación, transiciones, historial,
// aislamiento entre visitantes, accesibilidad (axe), móvil sin desbordes y consola limpia.
//   ATLAS_URL=http://localhost:3105 node src/atlas.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.env.ATLAS_URL ?? "http://localhost:3105";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
const failures = [];
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) failures.push(msg);
  console.log(`${cond ? "  ok " : "  FALLO"} ${msg}`);
};

async function visitor(viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport, locale: "es-CO" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // Los 4xx esperados (p. ej. 404 de un expediente ajeno) los registra el navegador como recurso fallido.
    if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  return { ctx, page, errors };
}

async function axe(page, label) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: "tag", values: tags } }), TAGS);
  ok(r.violations.length === 0, `axe sin violaciones: ${label}${r.violations.length ? ` → ${r.violations.map((v) => `${v.id}(${v.nodes.length})`).join(", ")}` : ""}`);
}

const noOverflow = async (page, label) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `sin desborde horizontal: ${label}`);

async function persona(page, name) {
  const select = page.locator("#persona");
  const value = await select.locator("option", { hasText: name }).getAttribute("value");
  await select.selectOption(value);
  await page.waitForURL(/\/expedientes$/);
  await page.getByText(`Actúas como ${name}`, { exact: false }).waitFor();
}

const status = (page) => page.locator("main h1 + div span").first().textContent();
const action = (page, label) => page.getByRole("complementary", { name: "Acciones" }).getByRole("button", { name: label, exact: true });

const A = await visitor();
const { page } = A;

console.log("Entrada y sesión");
await page.goto(`${BASE}/`);
await page.getByRole("heading", { name: "ATLAS" }).waitFor();
ok(await page.getByText("actores simulados", { exact: false }).isVisible(), "la entrada aclara que los roles son actores simulados");
await axe(page, "entrada");
await page.getByRole("button", { name: /Sofía Mejía/ }).click();
await page.waitForURL(/\/expedientes$/);
await page.locator("tbody tr").first().waitFor();
ok((await page.locator("tbody tr").count()) === 25, "la bandeja carga la primera página (25)");
await axe(page, "bandeja");
const cookies = await A.ctx.cookies();
const sc = cookies.find((c) => c.name === "atlas_session");
ok(sc && sc.httpOnly && sc.secure && sc.sameSite === "Lax" && sc.path === "/api", "cookie HttpOnly, Secure, SameSite=Lax, Path=/api");
ok(!(await page.evaluate(() => document.cookie.includes("atlas_session"))), "la cookie no es legible desde JavaScript");

console.log("Formulario dinámico (Operador)");
await page.getByRole("link", { name: "Nuevo expediente" }).first().click();
await page.getByRole("heading", { name: "Nuevo expediente" }).waitFor();
await page.getByLabel(/Reembolso de gastos/).check();
await page.getByRole("button", { name: "Siguiente" }).click();
ok(await page.locator("#error-summary").isVisible(), "el resumen de errores aparece si falta el título");
await page.locator("#f-title").fill("Curso de pruebas automatizadas");
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("heading", { name: "Gasto" }).or(page.getByText("Gasto", { exact: true })).first().waitFor();
await page.getByRole("button", { name: "Siguiente" }).click();
ok((await page.locator("#error-summary li").count()) >= 3, "un paso vacío lista los campos obligatorios");
await page.getByLabel("Tipo de gasto").selectOption("Viaje");
ok(await page.getByLabel("Destino del viaje").isVisible(), "campo condicional visible (Viaje → destino)");
await page.getByLabel("Tipo de gasto").selectOption("Formación");
ok((await page.getByLabel("Destino del viaje").count()) === 0, "campo condicional oculto al cambiar el tipo");
await page.getByLabel("Fecha del gasto").fill("2026-12-01");
await page.getByLabel("Importe").fill("900");
await page.getByLabel("Importe").blur();
ok(await page.getByText("Mínimo $ 1.000").or(page.getByText(/Mínimo \$\s?1\.000/)).first().isVisible(), "validación de mínimo en el importe");
await page.getByLabel("Importe").fill("350000");
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("heading", { name: "Revisa antes de enviar" }).waitFor();
await axe(page, "formulario (revisión)");
await page.getByText(/Progreso guardado en este navegador/).waitFor();

console.log("Autoguardado y recuperación");
await page.reload();
await page.getByRole("button", { name: "Recuperar" }).click();
await page.getByRole("heading", { name: "Revisa antes de enviar" }).waitFor();
ok(await page.getByText("Curso de pruebas automatizadas").isVisible(), "el borrador local se recupera con sus datos y su paso");
await page.getByRole("button", { name: "Enviar a revisión" }).click();
await page.waitForURL(/\/expedientes\/EXP-\d{5}$/);
const caseUrl = page.url();
const caseId = caseUrl.split("/").pop();
ok((await status(page)) === "Enviado", `el expediente ${caseId} queda Enviado`);
await page.reload();
ok((await status(page)) === "Enviado", "persiste tras recargar");
ok((await action(page, "Tomar para revisión").count()) === 0, "segregación: quien lo creó no ve «Tomar para revisión»");
await page.getByText(/Acciones no disponibles/).click();
ok(await page.getByText(/Segregación de funciones/).isVisible(), "la interfaz explica la segregación de funciones");
await axe(page, "detalle");

console.log("Consulta (sólo lectura)");
await persona(page, "Ana Restrepo");
ok((await page.getByRole("link", { name: "Nuevo expediente" }).count()) === 0, "Consulta no ve «Nuevo expediente»");
await page.goto(caseUrl);
await page.getByRole("heading", { name: "Historial" }).waitFor();
ok((await page.getByRole("complementary", { name: "Acciones" }).locator("button.btn").count()) === 0, "Consulta no tiene acciones");
ok((await page.locator("#asignar").count()) === 0 && (await page.locator("#nuevo-comentario").count()) === 0, "Consulta no puede asignar ni comentar");
await page.goto(`${BASE}/expedientes/nuevo`);
await page.getByText("Tu rol sólo permite consultar").waitFor();
ok(await page.getByText("Tu rol sólo permite consultar").isVisible(), "Consulta no puede abrir el alta");
const forced = await page.evaluate(async () => (await fetch("/api/atlas/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ categoryId: "reembolso", title: "Forzado", priority: "low", data: {} }) })).status);
ok(forced === 403, "la API rechaza a Consulta aunque se salte la interfaz (403)");

console.log("Administrador asigna");
await persona(page, "Valeria Torres");
await page.goto(caseUrl);
await page.locator("#asignar").selectOption({ label: "Diego Rojas · Mesa de operaciones" });
await page.locator("#responsable + p", { hasText: "Diego Rojas" }).waitFor();
await page.getByRole("link", { name: "Auditoría" }).click();
await page.getByRole("heading", { name: "Auditoría" }).waitFor();
await page.getByText("Asignó").first().waitFor();
ok(await page.getByText("Asignó").first().isVisible(), "la auditoría registra la asignación");
await axe(page, "auditoría");

console.log("Revisión, petición de información, aprobación y cierre");
await persona(page, "Diego Rojas");
await page.goto(caseUrl);
await action(page, "Tomar para revisión").click();
await action(page, "Pedir información").waitFor();
ok((await status(page)) === "En revisión", "el asignado toma el expediente");
await action(page, "Pedir información").click();
await page.getByLabel(/comentario obligatorio/).fill("Adjunta el certificado del curso.");
await page.getByRole("button", { name: "Confirmar" }).click();
await page.getByText("Requiere información", { exact: true }).first().waitFor();
await persona(page, "Sofía Mejía");
await page.goto(caseUrl);
await action(page, "Información aportada").click();
await page.getByLabel(/comentario obligatorio/).fill("Certificado enviado.");
await page.getByRole("button", { name: "Confirmar" }).click();
await page.getByText("En revisión", { exact: true }).first().waitFor();
await persona(page, "Diego Rojas");
await page.goto(caseUrl);
await action(page, "Aprobar").click();
await action(page, "Cerrar expediente").click();
await page.getByText("Cerrado", { exact: true }).first().waitFor();
await page.reload();
ok((await status(page)) === "Cerrado", "el expediente queda Cerrado y persiste");
const history = await page.locator("#historial ~ ol li").allTextContents();
const order = ["Cerrado", "Aprobado", "Requiere información → En revisión", "En revisión → Requiere información", "Enviado → En revisión", "asignó a Diego Rojas", "Borrador → Enviado", "creó el expediente"];
let cursor = 0;
for (const h of history) if (cursor < order.length && h.includes(order[cursor])) cursor++;
ok(cursor === order.length, `historial completo y ordenado (${history.length} entradas)`);

console.log("Validación asíncrona");
await persona(page, "Sofía Mejía");
const seededNit = await page.evaluate(async () => {
  const list = await (await fetch("/api/atlas/cases?category=proveedor&view=all&limit=50")).json();
  const c = list.items.find((x) => x.status !== "rejected" && x.data.nit);
  return c?.data.nit;
});
await page.goto(`${BASE}/expedientes/nuevo`);
await page.getByLabel(/Alta de proveedor/).check();
await page.locator("#f-title").fill("Proveedor duplicado");
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByLabel("NIT").fill(seededNit);
await page.getByLabel("NIT").blur();
await page.getByText("Ya existe un proveedor con este NIT.").waitFor({ timeout: 5000 }).catch(() => undefined);
ok(await page.getByText("Ya existe un proveedor con este NIT.").isVisible(), "el NIT existente se detecta mientras se escribe");

console.log("Aislamiento entre visitantes");
const B = await visitor();
await B.page.goto(`${BASE}/`);
await B.page.getByRole("button", { name: /Sofía Mejía/ }).click();
await B.page.waitForURL(/\/expedientes$/);
await B.page.locator("#buscar").fill("Curso de pruebas automatizadas");
await B.page.getByText(/^0 expedientes/).waitFor();
ok(true, "otro visitante no encuentra el expediente al buscarlo");
await B.page.goto(caseUrl);
await B.page.getByText(/No existe en tu espacio/).waitFor();
const otherTitle = await B.page.locator("main h1").textContent();
ok(otherTitle === `Expediente ${caseId}` || (await B.page.getByText(/No existe en tu espacio/).isVisible()), "otro visitante no accede por URL directa");

console.log("Móvil (375 px) y tema oscuro");
const M = await visitor({ width: 375, height: 800 });
await M.page.goto(`${BASE}/`);
await noOverflow(M.page, "entrada 375");
await M.page.getByRole("button", { name: /Valeria Torres/ }).click();
await M.page.waitForURL(/\/expedientes$/);
await M.page.locator("main ul li").first().waitFor();
await noOverflow(M.page, "bandeja 375");
await M.page.locator("main ul li a").first().click();
await M.page.getByRole("heading", { name: "Historial" }).waitFor();
await noOverflow(M.page, "detalle 375");
await M.page.goto(`${BASE}/expedientes/nuevo`);
await M.page.getByLabel(/Solicitud de compra/).check();
await M.page.locator("#f-title").fill("Compra de monitores");
await M.page.getByRole("button", { name: "Siguiente" }).click();
await M.page.getByRole("button", { name: "Siguiente" }).click();
await noOverflow(M.page, "formulario 375");
await M.page.getByRole("button", { name: "Oscuro" }).click();
ok((await M.page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "cambio a tema oscuro");
await axe(M.page, "formulario en móvil y tema oscuro");

console.log("Consola");
for (const [n, v] of [["A", A], ["B", B], ["móvil", M]]) ok(v.errors.length === 0, `sin errores de consola (${n})${v.errors.length ? `: ${v.errors.join(" | ")}` : ""}`);

await browser.close();
console.log(`\n${checks - failures.length}/${checks} comprobaciones correctas`);
if (failures.length) {
  console.log(`Fallos:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
