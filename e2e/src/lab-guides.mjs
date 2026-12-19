// E2E del kit de onboarding (@portfolio/onboarding/kit) en Angular, Vue y Svelte.
// Para cada laboratorio en ejecución: invitación, recorrido completo con navegación, pausa al
// navegar por cuenta propia, continuación, centro de recorridos y editor; escritorio y móvil;
// también dentro del host (/lab/<id>) si HOST_URL responde.
// Uso: node src/lab-guides.mjs  (ONLY=angular,vue,svelte · ANGULAR_URL, VUE_URL, SVELTE_URL, HOST_URL)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const LABS = {
  angular: process.env.ANGULAR_URL ?? "http://localhost:3004",
  vue: process.env.VUE_URL ?? "http://localhost:3002",
  svelte: process.env.SVELTE_URL ?? "http://localhost:3003",
};
const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const ONLY = process.env.ONLY?.split(",");
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  ✔" : "  ✘"} ${msg}`);
  if (!cond) failures++;
};
// Node resuelve «localhost» a IPv6 y algunos servidores escuchan sólo en IPv4: se prueban ambos.
const up = async (url) => {
  for (const u of [url, url.replace("localhost", "127.0.0.1")]) {
    try {
      if ((await fetch(u, { signal: AbortSignal.timeout(15000) })).ok) return true;
    } catch {
      /* siguiente */
    }
  }
  return false;
};

/** Estado del kit y del <pf-tour> dentro de un documento. */
const state = (frame) =>
  frame.evaluate(() => {
    const guide = document.querySelector("pf-lab-guide")?.shadowRoot;
    const tour = document.querySelector("pf-tour");
    const card = tour?.shadowRoot?.querySelector("[role='dialog']");
    const toast = guide?.querySelector(".toast");
    const r = card?.getBoundingClientRect();
    return {
      mounted: Boolean(guide),
      toast: toast && !toast.hidden ? toast.getAttribute("data-testid") : null,
      open: Boolean(tour?.view),
      title: tour?.view?.step.title ?? null,
      index: tour?.view?.index ?? null,
      total: tour?.view?.total ?? null,
      fits: r ? r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 : null,
      missing: Boolean(tour?.shadowRoot?.querySelector(".missing:not([hidden])")),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      centerOpen: Boolean(guide?.querySelector("dialog.center")?.open),
      editorOpen: Boolean(guide?.querySelector("dialog.editor")?.open),
      editorReady: Boolean(guide?.querySelector("pf-tour-editor")?.shadowRoot?.childElementCount),
      items: [...(guide?.querySelectorAll("[data-tour-item]") ?? [])].map((n) => n.getAttribute("data-tour-item")),
    };
  });
const press = (frame, sel) => frame.evaluate((s) => document.querySelector("pf-lab-guide").shadowRoot.querySelector(s).click(), sel);
const tourButton = (frame, cls) => frame.evaluate((c) => document.querySelector("pf-tour").shadowRoot.querySelector(c).click(), cls);
const waitFor = async (frame, pred, ms = 8000) => {
  const end = Date.now() + ms;
  let s = await state(frame);
  while (!pred(s) && Date.now() < end) {
    await new Promise((r) => setTimeout(r, 150));
    s = await state(frame);
  }
  return s;
};

async function run(id, url, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(url, { waitUntil: "load" });
  const tag = `${id} ${viewport.width}px`;

  let s = await waitFor(page, (x) => x.toast === "tour-invite", 20000);
  ok(s.mounted && s.toast === "tour-invite", `${tag}: invitación visible sin abrir el recorrido`);
  ok(!s.open, `${tag}: el recorrido no se abre solo`);

  await press(page, "[data-start-intro]");
  s = await waitFor(page, (x) => x.open);
  ok(s.open && s.index === 0, `${tag}: «Empezar recorrido» abre el paso 1 de ${s.total}`);
  const total = s.total ?? 0;
  const titles = [];
  for (let i = 0; i < total; i++) {
    s = await waitFor(page, (x) => x.open && x.index === i && !x.missing && x.fits, 6000);
    titles.push(s.title);
    ok(s.open && s.index === i && !s.missing && s.fits && !s.overflow, `${tag}: paso ${i + 1} «${s.title}» señala su elemento y cabe en pantalla${s.missing || !s.fits || s.overflow ? ` (missing=${s.missing} fits=${s.fits} overflow=${s.overflow})` : ""}`);
    if (i === 1) {
      // Cerrar a mitad pausa el recorrido (no lo abandona).
      await tourButton(page, ".x");
      s = await waitFor(page, (x) => x.toast === "tour-notice");
      ok(!s.open && s.toast === "tour-notice", `${tag}: cerrar en el paso 2 lo pausa con aviso`);
      await press(page, "[data-resume]");
      s = await waitFor(page, (x) => x.open && x.index === 1);
      ok(s.open && s.index === 1, `${tag}: «Continuar» retoma en el paso 2`);
    }
    await tourButton(page, ".next");
  }
  s = await waitFor(page, (x) => !x.open && x.toast === "tour-notice");
  ok(!s.open && s.toast === "tour-notice", `${tag}: al terminar se muestra «Recorrido completado»`);

  await press(page, ".launch");
  s = await waitFor(page, (x) => x.centerOpen && x.items.length > 0);
  ok(s.centerOpen && s.items.length >= 2, `${tag}: el lanzador abre el centro con ${s.items.length} recorridos`);
  await press(page, "[data-edit]");
  s = await waitFor(page, (x) => x.editorOpen && x.editorReady);
  ok(s.editorOpen && s.editorReady && !s.centerOpen, `${tag}: «Personalizar onboarding» abre el editor`);
  await page.keyboard.press("Escape");
  s = await waitFor(page, (x) => !x.editorOpen);
  ok(!s.editorOpen, `${tag}: Escape cierra el editor`);

  ok(errors.length === 0, `${tag}: sin errores de consola${errors.length ? `: ${errors.slice(0, 2).join(" | ")}` : ""}`);
  await ctx.close();
}

async function runEmbedded(id) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem("portfolio-onboarding", JSON.stringify({ v: 2, completed: [], dismissed: true, paused: {} })));
  await page.goto(`${HOST}/lab/${id}`, { waitUntil: "load" });
  const iframe = page.locator("main iframe").first();
  await iframe.waitFor({ timeout: 30000 });
  await iframe.scrollIntoViewIfNeeded();
  const frame = await (await iframe.elementHandle()).contentFrame();
  const s = await waitFor(frame, (x) => x.toast === "tour-invite", 30000);
  const top = await frame.evaluate(() => document.querySelector("pf-lab-guide").hasAttribute("data-top"));
  ok(s.toast === "tour-invite" && top, `${id} en el host: invitación visible y colocada arriba`);
  await press(frame, "[data-start-intro]");
  const t = await waitFor(frame, (x) => x.open);
  ok(t.open && !t.missing, `${id} en el host: el recorrido arranca dentro del iframe`);
  await ctx.close();
}

// axe (WCAG 2.2 A/AA) con la tarjeta del recorrido abierta y con el centro abierto, en claro y oscuro.
const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
async function axeOverlays(id, url) {
  for (const colorScheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ colorScheme, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "load" });
    await waitFor(page, (x) => x.toast === "tour-invite", 20000);
    const run = async (label) => {
      await page.waitForTimeout(600);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => {
        // eslint-disable-next-line no-undef
        const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
        return r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
      });
      ok(v.length === 0, `${id} ${colorScheme}: axe con ${label}${v.length ? ` — ${v.join(" ; ")}` : ""}`);
    };
    await press(page, "[data-start-intro]");
    await waitFor(page, (x) => x.open && x.fits);
    await run("la tarjeta del recorrido");
    await tourButton(page, ".skip");
    await press(page, ".launch");
    await waitFor(page, (x) => x.centerOpen);
    await run("el centro de recorridos");
    await ctx.close();
  }
}

const hostUp = await up(HOST);
for (const [id, url] of Object.entries(LABS)) {
  if (ONLY && !ONLY.includes(id)) continue;
  if (!(await up(url))) {
    console.log(`\n# ${id}: ${url} no responde, se omite`);
    continue;
  }
  console.log(`\n# ${id}`);
  await run(id, url, { width: 1280, height: 900 });
  await run(id, url, { width: 375, height: 667 });
  await axeOverlays(id, url);
  if (hostUp) await runEmbedded(id);
}
await browser.close();
console.log(failures ? `\n${failures} comprobación(es) fallida(s)` : "\nTodo correcto");
process.exit(failures ? 1 : 0);
