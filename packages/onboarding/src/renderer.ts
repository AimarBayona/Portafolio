import type { TourAppearance } from "./appearance";
import { TEMPLATES } from "./appearance";
import type { Placement } from "./schema";

/**
 * <pf-tour>: renderizador de recorridos independiente del framework (Custom Element + Shadow
 * DOM). Los estilos no se filtran a la página ni la página a él; sólo hereda las variables
 * CSS del sistema de diseño (--color-*, --font-*), que atraviesan el shadow root.
 *
 * Es el mismo componente en el laboratorio y en la vista previa del editor (`preview`): lo que
 * se ve al editar es exactamente lo que verá el visitante.
 *
 * No bloquea la aplicación: overlay y resaltado ignoran el puntero; sólo la tarjeta lo recibe.
 * Eventos (bubbles + composed): tour-next, tour-prev, tour-close (pausa), tour-skip
 * (abandona) y tour-goto (detail: índice).
 */

export type TourView = {
  tourTitle: string;
  step: { id: string; title: string; body: string; hint?: string; target?: string; placement?: Placement };
  index: number;
  total: number;
  /** Títulos de todos los pasos visibles (índice lateral y progreso por pasos). */
  stepTitles: readonly string[];
};

export type TourLabels = {
  next: string;
  prev: string;
  finish: string;
  close: string;
  skip: string;
  stepOf: (index: number, total: number) => string;
  missing: string;
  hint: string;
};

export const DEFAULT_TOUR_LABELS: TourLabels = {
  next: "Siguiente",
  prev: "Anterior",
  finish: "Terminar",
  close: "Cerrar y continuar después",
  skip: "Saltar recorrido",
  stepOf: (i, n) => `Paso ${i + 1} de ${n}`,
  missing: "El elemento de este paso no está visible en esta pantalla: el paso se muestra centrado.",
  hint: "Pruébalo",
};

export type TourElement = HTMLElement & {
  view: TourView | null;
  appearance: TourAppearance;
  labels: TourLabels;
  /** Vista previa: se dibuja dentro de `stage` (posición absoluta) y busca allí el elemento. */
  preview: boolean;
  stage: HTMLElement | null;
  /** Recalcula la posición (p. ej. tras un cambio de layout que no dispara resize). */
  reposition: () => void;
};

export const TOUR_TAG = "pf-tour";

const ICONS: Record<string, string> = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
};
const icon = (name: string, size = 16) =>
  `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ""}</svg>`;

const STYLE = `
:host { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; display: block;
  --acc: var(--t-accent, var(--color-brand, #149eca));
  --acc-ink: var(--t-accent-ink, var(--color-brand-contrast, #0b1320));
  font-family: var(--t-font, inherit); }
:host([preview]) { position: absolute; z-index: 1; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.overlay { position: absolute; inset: 0; background: rgb(8 10 20 / var(--t-ov, 0)); }
.overlay[data-kind="blur"] { backdrop-filter: blur(calc(var(--t-ov, 0) * 10px)); -webkit-backdrop-filter: blur(calc(var(--t-ov, 0) * 10px)); }
.overlay[hidden], .hole[hidden], .ring[hidden] { display: none; }
.hole { position: absolute; border-radius: 10px; box-shadow: 0 0 0 200vmax rgb(8 10 20 / var(--t-ov, 0)); transition: all var(--t-move, 0ms) ease; }
.ring { position: absolute; border-radius: 10px; border: 2px solid var(--acc); box-shadow: 0 0 0 4px color-mix(in srgb, var(--acc) 22%, transparent); transition: all var(--t-move, 0ms) ease; }
.ring[data-pulse] { animation: pulse 1.6s ease-in-out infinite; }
@keyframes pulse { 50% { box-shadow: 0 0 0 9px color-mix(in srgb, var(--acc) 0%, transparent); } }

.card { position: absolute; pointer-events: auto; width: var(--t-width, 360px); max-width: calc(100% - 24px);
  max-height: calc(100% - 24px); overflow: auto; overscroll-behavior: contain;
  color: var(--fg); background: color-mix(in srgb, var(--bg) var(--t-opacity, 100%), transparent);
  backdrop-filter: blur(var(--t-blur, 0px)); -webkit-backdrop-filter: blur(var(--t-blur, 0px));
  border-radius: var(--t-radius, 12px); border: 1px solid var(--bd); box-shadow: var(--sh);
  font-size: var(--t-size, 0.9375rem); line-height: 1.5; container-type: inline-size; transition: left var(--t-move, 0ms) ease, top var(--t-move, 0ms) ease; }
.card[data-surface="surface"] { --bg: var(--color-surface, #fff); --fg: var(--color-foreground, var(--color-text, #14161f)); --mut: var(--color-muted-foreground, var(--color-text-muted, #4b5160)); }
.card[data-surface="tinted"] { --bg: color-mix(in srgb, var(--acc) 9%, var(--color-surface, #fff)); --fg: var(--color-foreground, var(--color-text, #14161f)); --mut: var(--color-muted-foreground, var(--color-text-muted, #4b5160)); }
.card[data-surface="inverse"] { --bg: var(--color-foreground, var(--color-text, #14161f)); --fg: var(--color-background, #fff); --mut: color-mix(in srgb, var(--color-background, #fff) 74%, transparent); }
.card[data-border="none"] { --bd: transparent; }
.card[data-border="subtle"] { --bd: color-mix(in srgb, var(--fg) 14%, transparent); }
.card[data-border="strong"] { --bd: color-mix(in srgb, var(--fg) 40%, transparent); }
.card[data-border="accent"] { --bd: var(--acc); border-width: 1px 1px 1px 4px; }
.card[data-shadow="none"] { --sh: none; }
.card[data-shadow="soft"] { --sh: 0 8px 24px rgb(0 0 0 / 0.12); }
.card[data-shadow="deep"] { --sh: 0 24px 64px rgb(0 0 0 / 0.28), 0 2px 6px rgb(0 0 0 / 0.12); }
.card[data-anchor="dock"] { border-radius: var(--t-radius, 8px); }

.inner { display: grid; gap: 0.75em; padding: 1.1em 1.2em; }
.card[data-layout="compact"] .inner { gap: 0.5em; padding: 0.8em 0.9em; }
.card[data-layout="split"] .inner { grid-template-columns: minmax(0, 11em) minmax(0, 1fr); column-gap: 1.4em; }
.card[data-layout="split"] .index { display: grid; }
.card[data-layout="split"] .main { grid-column: 2; }
@container (max-width: 30em) { .card[data-layout="split"] .inner { grid-template-columns: 1fr; } .card[data-layout="split"] .index { display: none; } }
.index { display: none; align-content: start; gap: 0.15em; margin: 0; padding: 0 1.1em 0 0; border-right: 1px solid color-mix(in srgb, var(--fg) 12%, transparent); list-style: none; font-size: 0.8em; grid-row: 1 / span 2; }
.index li { color: var(--mut); padding: 0.2em 0; display: flex; gap: 0.5em; }
.index li[aria-current] { color: var(--fg); font-weight: 600; }
.index li span:first-child { font-family: var(--font-mono, ui-monospace, monospace); opacity: 0.7; }
.main { display: grid; gap: 0.6em; min-width: 0; }

.top { display: flex; align-items: center; gap: 0.5em; }
.eyebrow { margin: 0; flex: 1; min-width: 0; font-size: 0.72em; letter-spacing: 0.08em; text-transform: uppercase; color: var(--mut); font-family: var(--font-mono, ui-monospace, monospace); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.badge { display: grid; place-items: center; width: 1.9em; height: 1.9em; border-radius: 0.5em; color: var(--acc); background: color-mix(in srgb, var(--acc) 14%, transparent); flex: none; }
.card[data-icons="off"] .badge { display: none; }
.x { all: unset; cursor: pointer; display: grid; place-items: center; width: 2.25em; height: 2.25em; border-radius: 0.5em; color: var(--mut); flex: none; }
.x:hover { color: var(--fg); background: color-mix(in srgb, var(--fg) 8%, transparent); }
h2 { margin: 0; font-size: 1.15em; line-height: 1.25; font-weight: 650; outline: none; }
.card[data-size="lg"] h2 { font-size: 1.45em; }
.body { margin: 0; color: var(--fg); opacity: 0.92; white-space: pre-line; }
.caret::after { content: "▍"; animation: blink 1s steps(1) infinite; color: var(--acc); }
@keyframes blink { 50% { opacity: 0; } }
.hint { margin: 0; display: flex; gap: 0.5em; align-items: flex-start; padding: 0.55em 0.7em; border-radius: calc(var(--t-radius, 12px) * 0.6);
  background: color-mix(in srgb, var(--acc) 12%, transparent); border: 1px solid color-mix(in srgb, var(--acc) 35%, transparent); font-size: 0.9em; }
.hint svg { flex: none; margin-top: 0.15em; color: var(--acc); }
.hint b { font-weight: 650; }
.missing { margin: 0; font-size: 0.82em; color: var(--mut); font-style: italic; }
.missing[hidden], .hint[hidden] { display: none; }

.foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6em; margin-top: 0.25em; }
.progress { flex: 1 1 auto; min-width: 6em; display: flex; align-items: center; gap: 0.35em; font-size: 0.8em; color: var(--mut); }
.dots { display: flex; gap: 0.35em; }
.dots i { width: 0.45em; height: 0.45em; border-radius: 99px; background: color-mix(in srgb, var(--fg) 22%, transparent); transition: all 160ms; }
.dots i[data-on] { width: 1.3em; background: var(--acc); }
.bar { flex: 1; height: 0.3em; border-radius: 99px; background: color-mix(in srgb, var(--fg) 14%, transparent); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--acc); width: 0; transition: width 240ms ease; }
.steps { display: flex; flex-wrap: wrap; gap: 0.3em; }
.steps button { all: unset; cursor: pointer; min-width: max(24px, 1.75em); height: max(24px, 1.75em); display: grid; place-items: center; border-radius: 0.4em; font-size: 0.85em;
  border: 1px solid color-mix(in srgb, var(--fg) 20%, transparent); font-family: var(--font-mono, ui-monospace, monospace); }
.steps button[aria-current] { background: var(--acc); color: var(--acc-ink); border-color: var(--acc); }
.steps button:focus-visible, .x:focus-visible, .btn:focus-visible, .skip:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
.actions { display: flex; gap: 0.4em; margin-left: auto; }
.btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 0.3em; min-height: 2.5em; padding: 0 0.95em; border-radius: calc(var(--t-radius, 12px) * 0.55); font-size: 0.9em; font-weight: 600; white-space: nowrap; }
.btn[disabled] { opacity: 0.4; cursor: default; }
.btn.primary { background: var(--acc); color: var(--acc-ink); }
.btn.secondary { color: var(--fg); border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent); }
.card[data-buttons="outline"] .btn.primary { background: transparent; color: var(--fg); border: 1.5px solid var(--acc); }
.card[data-buttons="ghost"] .btn { padding: 0 0.6em; }
.card[data-buttons="ghost"] .btn.primary { background: transparent; color: var(--acc); }
.card[data-buttons="ghost"] .btn.secondary { border-color: transparent; color: var(--mut); }
.card[data-buttons="pill"] .btn { border-radius: 99px; }
.card[data-buttons="command"] .btn { font-family: var(--font-mono, ui-monospace, monospace); font-weight: 500; border-radius: 4px; background: transparent; color: var(--fg); border: 1px solid color-mix(in srgb, var(--fg) 25%, transparent); }
.card[data-buttons="command"] .btn.primary { color: var(--acc); border-color: var(--acc); }
.card[data-buttons="command"] .btn::before { content: "$ "; opacity: 0.6; }
.btn:not([disabled]):hover { filter: brightness(1.08); }
.btn.secondary:not([disabled]):hover { background: color-mix(in srgb, var(--fg) 7%, transparent); }
.skip { all: unset; cursor: pointer; font-size: 0.8em; color: var(--mut); text-decoration: underline; text-underline-offset: 2px; padding: 0.4em 0; }
.skip:hover { color: var(--fg); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.card[data-enter="fade"] { animation: fade var(--t-duration) ease-out; }
.card[data-enter="slide"] { animation: slide var(--t-duration) cubic-bezier(.2,.8,.2,1); }
.card[data-enter="scale"] { animation: scale var(--t-duration) cubic-bezier(.2,.8,.2,1); }
.card[data-enter="type"] { animation: fade calc(var(--t-duration) / 2) ease-out; }
@keyframes fade { from { opacity: 0; } }
@keyframes slide { from { opacity: 0; transform: translateY(10px); } }
@keyframes scale { from { opacity: 0; transform: scale(0.96); } }
:host([data-reduced]) .card, :host([data-reduced]) .ring { animation: none !important; transition: none !important; }
:host([data-reduced]) .hole { transition: none; }
`;

type Rect = { left: number; top: number; width: number; height: number };

function contrastInk(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return l > 0.36 ? "#0b0d14" : "#ffffff";
}

const FONTS: Record<TourAppearance["font"], string> = {
  inherit: "inherit",
  sans: "var(--font-sans, ui-sans-serif, system-ui, sans-serif)",
  serif: "var(--font-serif, Georgia, 'Times New Roman', serif)",
  mono: "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)",
};
const SIZES: Record<TourAppearance["textSize"], string> = { sm: "0.875rem", md: "0.9375rem", lg: "1.0625rem" };

function reducedMotion(): boolean {
  const root = document.documentElement;
  return root.dataset["motion"] === "off" || root.dataset["reduceMotion"] === "always" || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/** Registra <pf-tour> (idempotente). La clase se crea aquí: importar el módulo en un servidor no toca el DOM. */
export function defineTourElement(): void {
  if (typeof customElements === "undefined" || customElements.get(TOUR_TAG)) return;

  class PfTour extends HTMLElement implements TourElement {
    #view: TourView | null = null;
    #appearance: TourAppearance = TEMPLATES.spotlight.appearance;
    #labels: TourLabels = DEFAULT_TOUR_LABELS;
    #preview = false;
    #stage: HTMLElement | null = null;
    #root: ShadowRoot;
    #els!: Record<string, HTMLElement>;
    #target: Element | null = null;
    #missing = false;
    #lastKey = "";
    #watch: MutationObserver | null = null;
    #watchTimer = 0;
    #raf = 0;
    #typeTimer = 0;
    #resize: ResizeObserver | null = null;
    #cleanup: (() => void)[] = [];

    constructor() {
      super();
      this.#root = this.attachShadow({ mode: "open" });
      this.#root.innerHTML = `<style>${STYLE}</style>
<div class="overlay" part="overlay" hidden></div>
<div class="hole" part="hole" hidden></div>
<div class="ring" part="ring" hidden></div>
<section class="card" part="card" role="dialog" aria-modal="false" aria-labelledby="t" aria-describedby="b">
  <div class="inner">
    <ol class="index" aria-hidden="true"></ol>
    <div class="main">
      <div class="top"><span class="badge">${icon("compass")}</span><p class="eyebrow"></p><button class="x" type="button">${icon("close", 18)}</button></div>
      <h2 id="t" tabindex="-1"></h2>
      <p class="body" id="b"><span class="sr full"></span><span class="typed" aria-hidden="true"></span></p>
      <p class="hint" hidden>${icon("hint")}<span><b></b> <span class="hint-text"></span></span></p>
      <p class="missing" hidden></p>
      <div class="foot">
        <div class="progress"></div>
        <div class="actions"><button class="btn secondary prev" type="button"></button><button class="btn primary next" type="button"></button></div>
      </div>
      <button class="skip" type="button"></button>
    </div>
  </div>
  <p class="sr live" aria-live="polite"></p>
</section>`;
      const q = (s: string) => this.#root.querySelector(s) as HTMLElement;
      this.#els = {
        overlay: q(".overlay"), hole: q(".hole"), ring: q(".ring"), card: q(".card"), index: q(".index"), eyebrow: q(".eyebrow"), close: q(".x"),
        title: q("h2"), full: q(".full"), typed: q(".typed"), hint: q(".hint"), hintLabel: q(".hint b"), hintText: q(".hint-text"), missing: q(".missing"),
        progress: q(".progress"), prev: q(".prev"), next: q(".next"), skip: q(".skip"), live: q(".live"),
      };
      const emit = (type: string, detail?: unknown) => this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
      this.#els["next"]!.addEventListener("click", () => emit("tour-next"));
      this.#els["prev"]!.addEventListener("click", () => emit("tour-prev"));
      this.#els["close"]!.addEventListener("click", () => emit("tour-close"));
      this.#els["skip"]!.addEventListener("click", () => emit("tour-skip"));
      this.#els["progress"]!.addEventListener("click", (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-i]");
        if (b) emit("tour-goto", Number(b.dataset["i"]));
      });
      this.#els["card"]!.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          emit("tour-close");
        } else if (e.key === "ArrowRight" && !(e.target as HTMLElement).closest(".steps")) {
          e.preventDefault();
          emit("tour-next");
        } else if (e.key === "ArrowLeft" && !(e.target as HTMLElement).closest(".steps")) {
          e.preventDefault();
          emit("tour-prev");
        }
      });
    }

    get view() { return this.#view; }
    set view(v: TourView | null) { this.#view = v; this.#render(); }
    get appearance() { return this.#appearance; }
    set appearance(a: TourAppearance) { this.#appearance = a; this.#lastKey = ""; this.#render(); }
    get labels() { return this.#labels; }
    set labels(l: TourLabels) { this.#labels = l; this.#render(); }
    get preview() { return this.#preview; }
    set preview(p: boolean) { this.#preview = p; this.toggleAttribute("preview", p); this.#render(); }
    get stage() { return this.#stage; }
    set stage(s: HTMLElement | null) { this.#stage = s; this.#lastKey = ""; this.#render(); }
    reposition = () => this.#schedule();

    connectedCallback() {
      const on = (target: EventTarget, type: string, fn: () => void, opts?: AddEventListenerOptions) => {
        target.addEventListener(type, fn, opts);
        this.#cleanup.push(() => target.removeEventListener(type, fn, opts));
      };
      on(window, "resize", this.reposition);
      on(window, "scroll", this.reposition, { capture: true, passive: true });
      if (typeof ResizeObserver !== "undefined") {
        this.#resize = new ResizeObserver(() => this.#schedule());
        this.#resize.observe(this.#els["card"]!);
      }
      this.#render();
    }

    disconnectedCallback() {
      this.#cleanup.forEach((fn) => fn());
      this.#cleanup = [];
      this.#resize?.disconnect();
      this.#stopWatching();
      cancelAnimationFrame(this.#raf);
      clearInterval(this.#typeTimer);
    }

    #stopWatching() {
      this.#watch?.disconnect();
      this.#watch = null;
      clearTimeout(this.#watchTimer);
    }

    /** Busca el elemento; si aún no está (ruta cargando), observa el DOM hasta 2,5 s. */
    #locate(selector: string | undefined) {
      this.#stopWatching();
      this.#target = null;
      this.#missing = false;
      if (!selector) return;
      const scope: ParentNode = this.#stage ?? document;
      // Un mismo ancla puede existir varias veces (barra lateral en escritorio y botón en móvil):
      // se elige el primer elemento visible y, si ninguno lo está, el primero.
      const find = () => {
        try {
          const all = [...scope.querySelectorAll(selector)];
          return all.find((el) => el.getClientRects().length > 0) ?? all[0] ?? null;
        } catch {
          return null;
        }
      };
      this.#target = find();
      if (this.#target) return this.#reveal();
      this.#watch = new MutationObserver(() => {
        const el = find();
        if (!el) return;
        this.#target = el;
        this.#missing = false;
        this.#stopWatching();
        this.#reveal();
        this.#update();
      });
      this.#watch.observe(this.#stage ?? document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tour", "hidden", "open"] });
      this.#watchTimer = window.setTimeout(() => {
        this.#stopWatching();
        this.#missing = true;
        this.#update();
      }, 2500);
    }

    #reveal() {
      if (this.#preview || !this.#target) return;
      const r = this.#target.getBoundingClientRect();
      const visible = r.top >= 56 && r.bottom <= window.innerHeight - 16;
      if (!visible) this.#target.scrollIntoView?.({ block: r.height > window.innerHeight * 0.6 ? "start" : "center", behavior: reducedMotion() ? "auto" : "smooth" });
    }

    #render() {
      if (!this.isConnected) return;
      const v = this.#view;
      this.hidden = !v;
      if (!v) {
        this.#stopWatching();
        return;
      }
      const a = this.#appearance;
      const key = `${v.step.id}|${v.index}|${v.step.target ?? ""}`;
      const stepChanged = key !== this.#lastKey;
      this.#lastKey = key;
      const reduced = reducedMotion();
      this.toggleAttribute("data-reduced", reduced);

      // Variables visuales
      const s = this.style;
      if (a.accent) {
        s.setProperty("--t-accent", a.accent);
        s.setProperty("--t-accent-ink", contrastInk(a.accent));
      } else {
        s.removeProperty("--t-accent");
        s.removeProperty("--t-accent-ink");
      }
      s.setProperty("--t-font", FONTS[a.font]);
      s.setProperty("--t-size", SIZES[a.textSize]);
      s.setProperty("--t-width", `${a.width}px`);
      s.setProperty("--t-radius", `${a.radius}px`);
      s.setProperty("--t-opacity", `${a.opacity}%`);
      s.setProperty("--t-blur", `${a.blur}px`);
      s.setProperty("--t-ov", String(a.overlayOpacity / 100));
      s.setProperty("--t-duration", `${reduced ? 0 : a.duration}ms`);
      s.setProperty("--t-move", `${reduced ? 0 : Math.min(a.duration, 240)}ms`);

      const card = this.#els["card"]!;
      Object.assign(card.dataset, { surface: a.surface, border: a.border, shadow: a.shadow, layout: a.layout, buttons: a.buttons, icons: a.icons, anchor: a.anchor, size: a.textSize });

      const L = this.#labels;
      this.#els["eyebrow"]!.textContent = `${v.tourTitle} · ${v.index + 1}/${v.total}`;
      this.#els["close"]!.setAttribute("aria-label", L.close);
      this.#els["close"]!.title = L.close;
      this.#els["title"]!.textContent = v.step.title;
      this.#els["full"]!.textContent = v.step.body;
      this.#els["hint"]!.hidden = !v.step.hint;
      this.#els["hintLabel"]!.textContent = `${L.hint}:`;
      this.#els["hintText"]!.textContent = v.step.hint ?? "";
      this.#els["missing"]!.textContent = L.missing;
      const last = v.index + 1 >= v.total;
      const prev = this.#els["prev"] as HTMLButtonElement;
      prev.textContent = L.prev;
      prev.disabled = v.index === 0;
      this.#els["next"]!.textContent = last ? L.finish : L.next;
      this.#els["skip"]!.textContent = L.skip;
      this.#els["skip"]!.hidden = last;

      // Índice lateral (layout split) y progreso
      this.#els["index"]!.innerHTML = v.stepTitles.map((_t, i) => `<li${i === v.index ? ' aria-current="step"' : ""}><span>${String(i + 1).padStart(2, "0")}</span><span></span></li>`).join("");
      this.#els["index"]!.querySelectorAll("li span:last-child").forEach((el, i) => (el.textContent = v.stepTitles[i] ?? ""));
      this.#renderProgress(v, a);

      if (stepChanged) {
        this.#els["live"]!.textContent = `${L.stepOf(v.index, v.total)}: ${v.step.title}`;
        this.#typeBody(v.step.body, a.animation === "type" && !reduced);
        card.removeAttribute("data-enter");
        if (a.animation !== "none" && !reduced) {
          void card.offsetWidth; // reinicia la animación de entrada
          card.dataset["enter"] = a.animation;
        }
        this.#locate(v.step.target);
        if (!this.#preview) requestAnimationFrame(() => (this.#els["title"] as HTMLElement).focus({ preventScroll: true }));
      }
      this.#update();
    }

    #renderProgress(v: TourView, a: TourAppearance) {
      const p = this.#els["progress"]!;
      const label = this.#labels.stepOf(v.index, v.total);
      switch (a.progress) {
        case "dots":
          p.innerHTML = `<span class="dots" role="img" aria-label="${label}">${Array.from({ length: v.total }, (_, i) => `<i${i === v.index ? " data-on" : ""}></i>`).join("")}</span>`;
          break;
        case "bar":
          p.innerHTML = `<span class="bar" role="progressbar" aria-label="${label}" aria-valuemin="1" aria-valuemax="${v.total}" aria-valuenow="${v.index + 1}"><span style="width:${((v.index + 1) / v.total) * 100}%"></span></span><span aria-hidden="true">${v.index + 1}/${v.total}</span>`;
          break;
        case "fraction":
          p.innerHTML = `<span>[${v.index + 1}/${v.total}]</span>`;
          break;
        case "steps":
          p.innerHTML = `<span class="steps" role="group" aria-label="${label}">${Array.from({ length: v.total }, (_, i) => `<button type="button" data-i="${i}" aria-label="Ir al paso ${i + 1}"${i === v.index ? ' aria-current="step"' : ""}>${i + 1}</button>`).join("")}</span>`;
          break;
        case "none":
          p.innerHTML = `<span class="sr">${label}</span>`;
          break;
      }
    }

    #typeBody(text: string, animate: boolean) {
      clearInterval(this.#typeTimer);
      const typed = this.#els["typed"]!;
      typed.classList.remove("caret");
      if (!animate) {
        typed.textContent = text;
        return;
      }
      typed.textContent = "";
      typed.classList.add("caret");
      const total = Math.min(1400, text.length * 14);
      const perTick = Math.max(1, Math.ceil(text.length / (total / 16)));
      let i = 0;
      this.#typeTimer = window.setInterval(() => {
        i = Math.min(text.length, i + perTick);
        typed.textContent = text.slice(0, i);
        if (i >= text.length) {
          clearInterval(this.#typeTimer);
          typed.classList.remove("caret");
        }
      }, 16);
    }

    #schedule() {
      cancelAnimationFrame(this.#raf);
      this.#raf = requestAnimationFrame(() => this.#update());
    }

    #container(): Rect {
      if (this.#preview && this.#stage) {
        const r = this.#stage.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }
      return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }

    /** Posiciona tarjeta, overlay y resaltado. Sólo transform-free left/top: sin layout thrashing en bucle. */
    #update() {
      const v = this.#view;
      if (!v || !this.isConnected) return;
      const a = this.#appearance;
      const box = this.#container();
      const card = this.#els["card"]!;
      const margin = 12;
      const narrow = box.width < 640;
      this.#els["missing"]!.hidden = !(this.#missing && v.step.target);

      let tr: Rect | null = null;
      if (this.#target && this.#target.isConnected) {
        const r = this.#target.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) tr = { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height };
      }

      // Overlay y resaltado
      const pad = 6;
      const ring = this.#els["ring"]!;
      const hole = this.#els["hole"]!;
      const overlay = this.#els["overlay"]!;
      const spot = a.highlight === "spotlight" && tr && a.overlayOpacity > 0;
      overlay.hidden = a.overlay === "none" || a.overlayOpacity === 0 || Boolean(spot);
      overlay.dataset["kind"] = a.overlay;
      hole.hidden = !spot;
      ring.hidden = !tr || a.highlight === "none";
      ring.toggleAttribute("data-pulse", a.highlight === "pulse");
      if (tr) {
        const geo = { left: `${tr.left - pad}px`, top: `${tr.top - pad}px`, width: `${tr.width + pad * 2}px`, height: `${tr.height + pad * 2}px` };
        Object.assign(ring.style, geo);
        Object.assign(hole.style, geo);
      }

      // Tarjeta
      const cw = Math.min(card.offsetWidth || a.width, box.width - margin * 2);
      const ch = Math.min(card.offsetHeight || 200, box.height - margin * 2);
      let left: number;
      let top: number;
      const anchor = narrow && a.anchor !== "center" ? "dock" : a.anchor === "target" && !tr ? "center" : a.anchor;
      if (anchor === "center") {
        left = (box.width - cw) / 2;
        top = Math.max(margin, (box.height - ch) / 2);
      } else if (anchor === "dock") {
        left = (box.width - cw) / 2;
        top = box.height - ch - margin;
      } else if (anchor === "corner") {
        left = a.corner.endsWith("left") ? margin + 4 : box.width - cw - margin - 4;
        top = a.corner.startsWith("top") ? margin + 4 : box.height - ch - margin - 4;
      } else {
        const t = tr!;
        const gap = 14;
        const preferred = v.step.placement && v.step.placement !== "auto" && v.step.placement !== "center" ? v.step.placement : a.placement !== "auto" ? a.placement : null;
        const order = [...new Set([preferred, "bottom", "top", "right", "left"].filter(Boolean))] as ("top" | "bottom" | "left" | "right")[];
        const at = (side: "top" | "bottom" | "left" | "right") => {
          switch (side) {
            case "bottom": return { l: t.left + t.width / 2 - cw / 2, t: t.top + t.height + gap };
            case "top": return { l: t.left + t.width / 2 - cw / 2, t: t.top - ch - gap };
            case "right": return { l: t.left + t.width + gap, t: t.top + t.height / 2 - ch / 2 };
            case "left": return { l: t.left - cw - gap, t: t.top + t.height / 2 - ch / 2 };
          }
        };
        const fits = (p: { l: number; t: number }, side: string) =>
          side === "top" || side === "bottom" ? p.t >= margin && p.t + ch <= box.height - margin : p.l >= margin && p.l + cw <= box.width - margin;
        const side = order.find((sd) => fits(at(sd), sd));
        // Elementos más altos que la pantalla: la tarjeta se queda abajo, sobre el elemento.
        const p = side ? at(side) : { l: t.left + t.width / 2 - cw / 2, t: box.height - ch - margin };
        left = p.l;
        top = p.t;
      }
      left = Math.min(Math.max(margin, left), Math.max(margin, box.width - cw - margin));
      top = Math.min(Math.max(margin, top), Math.max(margin, box.height - ch - margin));
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(top)}px`;
    }
  }

  customElements.define(TOUR_TAG, PfTour);
}
