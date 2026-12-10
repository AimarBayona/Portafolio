// Métricas de carga en laboratorio sobre el build de producción del core (`next build && next start`).
// Emulación de móvil modesto: CPU 4× más lenta, latencia 150 ms, ~1,6 Mbps, viewport 390×844.
//  - LCP y FCP: PerformanceObserver.
//  - TBT (aprox. Lighthouse): Σ(longtask − 50 ms) entre FCP y 3 s después de `load`, sin interacción.
//  - CLS: acumulado durante un desplazamiento completo (captura contenido que entra con Reveal).
// INP requiere interacción real y se evalúa con RUM en producción (ver docs/TESTING.md).
import { chromium } from "playwright-core";

const BASE = process.env.HOST_URL ?? "http://localhost:3000";
const PATHS = ["/", "/projects", "/projects/portfolio-ecosystem", "/engineering/backend", "/engineering/data", "/architecture", "/responsive", "/cv", "/lab/react"];
const BUDGET = { LCP_ms: 2500, CLS: 0.1, TBT_ms: 600 };

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
const rows = [];

for (const path of PATHS) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await page.addInitScript(() => {
    const v = (window.__v = { lcp: 0, cls: 0, long: [] });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (v.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (v.cls += e.value))).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => v.long.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
  });
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  const { fcp, lcp, tbt } = await page.evaluate(() => {
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    const tbt = window.__v.long.filter(([s]) => s >= fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    return { fcp, lcp: window.__v.lcp, tbt };
  });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
  });
  await page.waitForTimeout(800);
  const cls = await page.evaluate(() => window.__v.cls);
  const js = await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.initiatorType === "script").reduce((a, r) => a + (r.transferSize || 0), 0));
  const row = { path, FCP_ms: Math.round(fcp), LCP_ms: Math.round(lcp), TBT_ms: Math.round(tbt), CLS: Number(cls.toFixed(3)), JS_kB: Math.round(js / 1024) };
  row.ok = row.LCP_ms <= BUDGET.LCP_ms && row.CLS <= BUDGET.CLS && row.TBT_ms <= BUDGET.TBT_ms ? "✔" : "✘";
  rows.push(row);
  await ctx.close();
}

console.table(rows);
console.log(`Presupuesto: LCP ≤ ${BUDGET.LCP_ms} ms · CLS ≤ ${BUDGET.CLS} · TBT ≤ ${BUDGET.TBT_ms} ms (CPU 4×)`);
await browser.close();
process.exit(rows.every((r) => r.ok === "✔") ? 0 : 1);
