// E2E del onboarding, el editor y la configuración del laboratorio React.
// Escritorio, tableta y móvil; en su dominio y dentro del host.
// Requiere el host y el laboratorio React en ejecución.
// Uso: node src/react-onboarding.mjs  (HOST_URL=http://localhost:3000, REACT_URL=http://localhost:3001 por defecto)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const REACT = process.env.REACT_URL ?? "http://localhost:3001";
const SHOTS = process.env.SHOTS; // carpeta opcional para capturas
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
const shot = async (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });

async function newPage(viewport, { reducedMotion = "no-preference" } = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return { ctx, page, errors };
}

const overflowX = (target) => target.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

/** Estado del <pf-tour> (Shadow DOM): visible, título del paso, si la tarjeta cabe en la ventana y si encontró su elemento. */
const tourInfo = (frame) =>
  frame.evaluate(() => {
    const el = document.querySelector("[data-testid='tour']");
    const card = el?.shadowRoot?.querySelector("[role='dialog']");
    if (!el || !card || !el.view) return { open: false };
    const r = card.getBoundingClientRect();
    const fits = r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    const missing = el.shadowRoot.querySelector(".missing:not([hidden])");
    return { open: true, title: card.querySelector("h2")?.textContent ?? "", index: el.view.index, total: el.view.total, fits, missing: Boolean(missing) };
  });
const tourClick = (frame, part) =>
  frame.evaluate((p) => {
    const root = document.querySelector("[data-testid='tour']")?.shadowRoot;
    const b = root?.querySelector(`button.${p}`) ?? [...(root?.querySelectorAll("button") ?? [])].find((x) => x.textContent?.trim() === p);
    b?.click();
    return Boolean(b);
  }, part);
const waitTour = (frame, pred, timeout = 8_000) =>
  attempt(async () => {
    const t0 = Date.now();
    for (;;) {
      if (pred(await tourInfo(frame))) return;
      if (Date.now() - t0 > timeout) throw new Error("timeout");
      await new Promise((r) => setTimeout(r, 120));
    }
  });

async function runIntro(frame, label, page) {
  const invite = frame.getByTestId("tour-invite");
  ok(await attempt(() => invite.waitFor({ timeout: 10_000 })), `${label}: la primera visita ofrece el recorrido (sin abrirlo solo)`);
  ok(!(await tourInfo(frame)).open, `${label}: el recorrido no se abre sin pedirlo`);
  await invite.getByRole("button", { name: /Empezar recorrido/ }).click();
  const started = await waitTour(frame, (t) => t.open && t.index === 0);
  ok(started, `${label}: «Empezar» abre el paso 1`);
  if (!started) console.log("    diagnóstico:", JSON.stringify(await frame.evaluate(() => ({ hash: location.hash, view: document.querySelector("[data-testid='tour']")?.view?.index ?? null, progress: localStorage.getItem("portfolio-onboarding:react"), notice: document.querySelector("[data-testid='tour-notice']")?.textContent?.slice(0, 90) }))));
  const first = await tourInfo(frame);
  ok(first.fits, `${label}: la tarjeta cabe en la ventana (paso 1)`);
  await shot(page, `${label}-tour-1`.replace(/\W+/g, "-"));

  // Avanzar todos los pasos: cada uno navega a su ruta, encuentra su elemento y cabe en pantalla.
  let fits = first.fits;
  let missing = first.missing;
  const total = first.total;
  for (let i = 1; i < total; i++) {
    await tourClick(frame, "next");
    const reached = await waitTour(frame, (t) => t.open && t.index === i);
    if (!reached) {
      ok(false, `${label}: el paso ${i + 1} se abre`);
      return;
    }
    await frame.waitForTimeout(350);
    const t = await tourInfo(frame);
    fits &&= t.fits;
    missing ||= t.missing;
    if (i === Math.floor(total / 2)) await shot(page, `${label}-tour-mid`.replace(/\W+/g, "-"));
  }
  ok(fits, `${label}: todas las tarjetas (${total} pasos) caben en la ventana`);
  ok(!missing, `${label}: todos los pasos encuentran su elemento`);
  await tourClick(frame, "next");
  ok(await waitTour(frame, (t) => !t.open), `${label}: «Terminar» cierra el recorrido`);
  ok(await attempt(() => frame.getByTestId("tour-notice").getByText("Recorrido completado").waitFor({ timeout: 4_000 })), `${label}: aviso de completado`);
}

for (const [label, viewport] of [
  ["escritorio", { width: 1440, height: 900 }],
  ["tableta", { width: 820, height: 1100 }],
  ["móvil", { width: 375, height: 760 }],
]) {
  console.log(`\n# Onboarding en el dominio de React (${label})`);
  const { ctx, page, errors } = await newPage(viewport);
  await page.goto(`${REACT}/`);
  await runIntro(page, label, page);

  // Pausar y continuar: cerrar en el paso 3 y reabrir en el mismo paso tras recargar.
  await page.getByTestId("tour-notice").getByRole("button", { name: "Cerrar aviso" }).click();
  await page.evaluate(() => (location.hash = "#/"));
  await page.getByRole("button", { name: /Ayuda/ }).click();
  await page.getByRole("button", { name: /Recorrido inicial/ }).click();
  ok(await waitTour(page, (t) => t.open && t.index === 0), `${label}: Ayuda → recorrido inicial lo reinicia`);
  await tourClick(page, "next");
  await waitTour(page, (t) => t.index === 1);
  await tourClick(page, "next");
  await waitTour(page, (t) => t.index === 2);
  await page.keyboard.press("Escape");
  ok(await waitTour(page, (t) => !t.open), `${label}: Escape cierra (pausa) el recorrido`);
  await page.reload();
  await page.getByRole("button", { name: /Ayuda/ }).click();
  await page.getByRole("button", { name: /Todos los recorridos/ }).click();
  const center = page.getByRole("dialog", { name: "Recorridos guiados" });
  ok(await attempt(() => center.getByText(/En pausa · paso 3 de/).waitFor({ timeout: 4_000 })), `${label}: el centro de recorridos muestra «en pausa · paso 3» tras recargar`);
  await center.getByRole("button", { name: "Continuar" }).first().click();
  ok(await waitTour(page, (t) => t.open && t.index === 2), `${label}: «Continuar» retoma en el paso 3`);
  await tourClick(page, "skip");
  ok(await waitTour(page, (t) => !t.open), `${label}: «Omitir» cierra el recorrido`);

  // Recorrido contextual desde un área.
  await page.evaluate(() => (location.hash = "#/forms"));
  const areaTour = page.getByTestId("area-tour");
  ok(await attempt(() => areaTour.waitFor({ timeout: 8_000 })), `${label}: el área ofrece su recorrido contextual`);
  await areaTour.click();
  ok(await waitTour(page, (t) => t.open && t.index === 0 && !t.missing && t.fits), `${label}: el recorrido contextual señala un elemento visible`);
  await page.keyboard.press("Escape");

  // Configuración: sobrescribir, ver «personalizado», heredar y restaurar.
  await page.getByRole("button", { name: "Configuración" }).click();
  const settings = page.getByRole("dialog", { name: "Configuración de React Lab" });
  await settings.waitFor();
  await settings.getByRole("group", { name: "Densidad" }).getByRole("radio", { name: "Compacta" }).check();
  ok((await page.evaluate(() => document.documentElement.dataset.density)) === "compact", `${label}: la densidad se aplica al instante`);
  ok(await settings.getByText("Personalizado en React").first().isVisible(), `${label}: la fila indica «Personalizado en React»`);
  await settings.getByRole("group", { name: "Tema" }).getByRole("radio", { name: "Oscuro" }).check();
  ok((await page.evaluate(() => document.documentElement.dataset.theme ?? document.documentElement.className)).includes("dark"), `${label}: el tema oscuro se aplica`);
  await shot(page, `${label}-settings`.replace(/\W+/g, "-"));
  ok(!(await overflowX(page)), `${label}: sin scroll horizontal con el panel abierto`);
  await settings.getByRole("button", { name: /Densidad: volver a heredar/ }).click();
  ok((await page.evaluate(() => document.documentElement.dataset.density)) !== "compact", `${label}: «Heredar» devuelve el valor heredado`);
  await settings.getByRole("button", { name: /Restaurar apariencia/ }).click();
  ok(await settings.getByText("Todo heredado").isVisible(), `${label}: restaurar deja todo heredado`);

  // Editor: cambiar plantilla y comprobar que el recorrido real la usa.
  await settings.getByRole("button", { name: /Abrir el editor/ }).click();
  const editor = page.getByRole("dialog", { name: "Editor del onboarding" });
  ok(await attempt(() => editor.locator("pf-tour-editor").waitFor({ timeout: 8_000 })), `${label}: el editor se carga bajo demanda`);
  const picked = await page.evaluate(() => {
    const root = document.querySelector("pf-tour-editor")?.shadowRoot;
    const radio = root?.querySelector("input[type='radio'][value='terminal']");
    radio?.click();
    return Boolean(radio);
  });
  ok(picked, `${label}: el editor ofrece la plantilla Terminal`);
  ok(
    (await page.evaluate(() => JSON.parse(localStorage.getItem("portfolio-onboarding-prefs:react") ?? "{}").template)) === "terminal",
    `${label}: el cambio se guarda al momento`,
  );
  await shot(page, `${label}-editor`.replace(/\W+/g, "-"));
  ok(!(await overflowX(page)), `${label}: sin scroll horizontal con el editor abierto`);
  const tried = await page.evaluate(() => {
    const root = document.querySelector("pf-tour-editor")?.shadowRoot;
    const b = [...(root?.querySelectorAll("button") ?? [])].find((x) => /Probar en el laboratorio/.test(x.textContent ?? ""));
    b?.click();
    return Boolean(b);
  });
  ok(tried && (await waitTour(page, (t) => t.open)), `${label}: «Probar en el laboratorio» abre el recorrido`);
  ok(
    await page.evaluate(() => document.querySelector("[data-testid='tour']")?.appearance?.anchor === "dock"),
    `${label}: el recorrido real usa la plantilla elegida (Terminal: anclado abajo)`,
  );
  await page.keyboard.press("Escape");

  ok(!(await overflowX(page)), `${label}: sin scroll horizontal`);
  ok(errors.length === 0, `${label}: sin errores de consola${errors.length ? ` (${errors.slice(0, 3).join(" | ")})` : ""}`);
  await ctx.close();
}

console.log("\n# Movimiento reducido");
{
  const { ctx, page, errors } = await newPage({ width: 1280, height: 800 }, { reducedMotion: "reduce" });
  await page.goto(`${REACT}/`);
  await page.getByTestId("tour-invite").getByRole("button", { name: /Empezar recorrido/ }).click();
  await waitTour(page, (t) => t.open);
  const animated = await page.evaluate(() => {
    const card = document.querySelector("[data-testid='tour']")?.shadowRoot?.querySelector("[role='dialog']");
    return card ? card.getAnimations().length + (card.dataset.enter ? 1 : 0) : -1;
  });
  ok(animated === 0, "con prefers-reduced-motion la tarjeta no anima");
  ok(errors.length === 0, "sin errores de consola");
  await ctx.close();
}

for (const [label, viewport] of [
  ["escritorio", { width: 1440, height: 900 }],
  ["móvil", { width: 375, height: 760 }],
]) {
  console.log(`\n# Dentro del host (${label})`);
  const { ctx, page, errors } = await newPage(viewport);
  await page.goto(`${HOST}/lab/react`);
  const frame = page.frameLocator("iframe[title*='React']");
  await frame.locator("h1").first().waitFor({ timeout: 30_000 });
  const f = page.frames().find((x) => x.url().startsWith(REACT));
  // Como un visitante: desplazarse hasta el laboratorio (lo fijo del iframe no arrastra el scroll del host).
  await page.locator("iframe[title*='React']").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await runIntro(f, `host ${label}`, page);

  // La configuración de React no cambia el host.
  const hostBefore = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme ?? document.documentElement.className, density: document.documentElement.dataset.density }));
  await frame.getByRole("button", { name: "Configuración" }).click();
  const settings = frame.getByRole("dialog", { name: "Configuración de React Lab" });
  ok(await attempt(() => settings.getByText(/Heredado del portafolio/).first().waitFor({ timeout: 5_000 })), `host ${label}: los valores se muestran como heredados del portafolio`);
  await settings.getByRole("group", { name: "Densidad" }).getByRole("radio", { name: "Amplia" }).check();
  ok((await f.evaluate(() => document.documentElement.dataset.density)) === "spacious", `host ${label}: React aplica su densidad`);
  const hostAfter = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme ?? document.documentElement.className, density: document.documentElement.dataset.density }));
  ok(JSON.stringify(hostBefore) === JSON.stringify(hostAfter), `host ${label}: el host no cambia`);
  await settings.getByRole("button", { name: /Restaurar apariencia/ }).click();
  ok(!(await overflowX(page)), `host ${label}: sin scroll horizontal en el host`);
  ok(errors.length === 0, `host ${label}: sin errores de consola${errors.length ? ` (${errors.slice(0, 3).join(" | ")})` : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} comprobaciones fallidas` : "\nTodo correcto");
process.exit(failures ? 1 : 0);
