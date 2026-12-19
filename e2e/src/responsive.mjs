// Auditoría responsive: desbordamiento horizontal y elementos fuera del viewport.
// Recorre las rutas del host y de los laboratorios (en su dominio y, para las páginas de
// laboratorio, también el documento del iframe) en anchos de 320 a 1920 px.
// Un elemento sólo cuenta como desbordado si sobresale del viewport y ningún ancestro lo
// recorta o lo hace desplazable a propósito (overflow-x distinto de visible).
// Uso: node src/responsive.mjs  (HOST_URL, REACT_URL, ANGULAR_URL, VUE_URL, SVELTE_URL; ONLY=host,react,...)
import { chromium } from "playwright-core";

const HOST = process.env.HOST_URL ?? "http://localhost:3000";
const LABS = {
  react: process.env.REACT_URL ?? "http://localhost:3001",
  vue: process.env.VUE_URL ?? "http://localhost:3002",
  svelte: process.env.SVELTE_URL ?? "http://localhost:3003",
  angular: process.env.ANGULAR_URL ?? "http://localhost:3004",
};
const ONLY = process.env.ONLY?.split(",");
const want = (id) => !ONLY || ONLY.includes(id);

const VIEWPORTS = [
  [320, 667],
  [375, 667],
  [390, 844],
  [640, 768], // equivale a 200 % de zoom en un portátil de 1280 px
  [768, 1024],
  [1024, 768],
  [1280, 900],
  [1440, 900],
  [1920, 1080],
].filter(([w]) => !process.env.WIDTHS || process.env.WIDTHS.split(",").includes(String(w)));

const HOST_PATHS = [
  "/", "/projects", "/projects/integracion-cores", "/projects/portfolio-ecosystem",
  "/engineering", "/engineering/frontend", "/engineering/backend", "/engineering/data", "/engineering/oracle", "/engineering/mongodb",
  "/architecture", "/lab", "/lab/react", "/lab/angular", "/lab/vue", "/lab/svelte", "/lab/monitor", "/lab/integration",
  "/responsive", "/cv", "/cockpit", "/design-system", "/ai-workflow", "/settings", "/workspace", "/sdk-playground",
];
const REACT_ROUTES = ["", "components/tabs", "components/popover", "forms", "state", "performance/bench", "performance/deferred", "resilience", "architecture", "exchange"];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
let problems = 0;
let checks = 0;

/** Se ejecuta en la página: devuelve el desbordamiento del documento y los peores elementos. */
const measure = () => {
  const vw = document.documentElement.clientWidth;
  const docOverflow = document.documentElement.scrollWidth - vw;
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX !== "visible" || s.contain.includes("paint")) return true;
    }
    return false;
  };
  const hidden = (el, s) => s.visibility === "hidden" || s.display === "none" || el.closest("[hidden],[aria-hidden='true'],dialog:not([open])");
  const out = [];
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right <= vw + 1 && r.left >= -1) continue;
    const s = getComputedStyle(el);
    if (hidden(el, s) || s.position === "fixed" && (r.left > vw || r.right < 0)) continue;
    // Contenido sr-only (1px recortado) y elementos fuera de pantalla a propósito.
    if (r.width <= 1 || s.clip !== "auto" || s.clipPath !== "none") continue;
    if (clipped(el)) continue;
    const id = el.id ? `#${el.id}` : "";
    const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : "";
    out.push({ sel: `${el.tagName.toLowerCase()}${id}${cls}`, over: Math.round(Math.max(r.right - vw, -r.left)), text: (el.textContent ?? "").trim().slice(0, 40) });
  }
  // Sólo los más externos: si un padre ya desborda, sus hijos repiten el problema.
  out.sort((a, b) => b.over - a.over);
  return { docOverflow, worst: out.slice(0, 4), count: out.length };
};

async function audit(target, label) {
  checks++;
  const m = await target.evaluate(measure).catch((e) => ({ error: String(e).slice(0, 120) }));
  if (m.error) {
    console.log(`  ? ${label}: ${m.error}`);
    return;
  }
  const bad = m.docOverflow > 1 || m.count > 0;
  if (!bad) return;
  problems++;
  console.log(`  ✘ ${label}: scroll horizontal ${m.docOverflow > 1 ? `${m.docOverflow}px` : "no"} · ${m.count} elemento(s) fuera`);
  for (const w of m.worst) console.log(`      +${w.over}px ${w.sel} «${w.text}»`);
}

const settle = (page, ms = 900) => page.waitForTimeout(ms);

for (const [w, h] of VIEWPORTS) {
  console.log(`\n# ${w}×${h}`);
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  // Sin invitaciones de recorrido: se audita el contenido (los avisos tienen su propio E2E).
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("portfolio-onboarding:react", JSON.stringify({ v: 2, completed: [], dismissed: true, paused: {} }));
      localStorage.setItem("portfolio-onboarding", JSON.stringify({ v: 2, completed: [], dismissed: true, paused: {} }));
    } catch {}
  });
  const page = await ctx.newPage();
  if (want("host")) {
    for (const path of HOST_PATHS) {
      await page.goto(HOST + path, { waitUntil: "load" }).catch(() => {});
      await settle(page, path.startsWith("/lab/") || path === "/workspace" ? 2500 : 900);
      await audit(page, `host ${path}`);
      // El documento del laboratorio dentro del iframe, con las dimensiones reales que le da el host.
      for (const f of page.frames()) {
        const lab = Object.entries(LABS).find(([, url]) => f.url().startsWith(url));
        if (lab && f !== page.mainFrame()) await audit(f, `host ${path} › iframe ${lab[0]}`);
      }
    }
  }
  for (const [id, url] of Object.entries(LABS)) {
    if (!want(id)) continue;
    const routes = id === "react" ? REACT_ROUTES.map((r) => `#/${r}`) : [""];
    for (const r of routes) {
      await page.goto(`${url}/${r}`, { waitUntil: "load" }).catch(() => {});
      await settle(page, 1200);
      await audit(page, `${id} ${r || "/"}`);
    }
    // Laboratorios con secciones por botones: se recorre cada una.
    if (id !== "react") {
      const nav = page.getByRole("navigation", { name: "Secciones" }).getByRole("button");
      const n = await nav.count();
      for (let i = 1; i < n; i++) {
        const b = nav.nth(i);
        if (!(await b.isVisible())) continue;
        const name = (await b.innerText()).trim().split("\n")[0];
        await b.click().catch(() => {});
        await settle(page, 900);
        await audit(page, `${id} · ${name}`);
      }
    }
  }
  await ctx.close();
}

await browser.close();
console.log(problems ? `\n${problems} de ${checks} vistas con desbordamiento` : `\nSin desbordamientos en ${checks} vistas`);
process.exit(problems ? 1 : 0);
