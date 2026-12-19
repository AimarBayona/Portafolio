import { coerceLabPrefs, defaultLabPrefs, labPrefsKey, labProgressKey, resolveAppearance, serializeLabPrefs, type LabOnboardingPrefs, type TemplateId } from "./appearance";
import { defineTourEditorElement, EDITOR_TAG, type TourEditorElement } from "./editor";
import { createOnboardingEngine, serializeProgress, type OnboardingEngine } from "./engine";
import { defineTourElement, TOUR_TAG, type TourElement } from "./renderer";
import type { Tour } from "./schema";

/**
 * Kit de onboarding para laboratorios sin React (Angular, Vue, Svelte): lo mismo que React
 * monta con sus componentes, en DOM puro y Shadow DOM, sobre el mismo motor, renderizador y
 * editor. El laboratorio sólo aporta sus recorridos y tres funciones de navegación.
 *
 * - Invitación discreta en la primera visita (nunca abre el recorrido sola).
 * - Lleva a la ruta de cada paso; si el visitante navega por su cuenta, el recorrido se pausa.
 * - Lanzador permanente «Recorridos»: centro con estado y acciones, y editor de apariencia y pasos.
 * - Preferencias y progreso con claves propias del laboratorio (no afectan a nadie más).
 */
export type LabGuideOptions = {
  /** Identificador del laboratorio: claves de almacenamiento propias. */
  lab: string;
  /** Nombre visible («Angular Enterprise Architecture Lab»). */
  labName: string;
  tours: readonly Tour[];
  /** Recorrido que se ofrece en la primera visita. */
  introTour: string;
  /** Ruta canónica actual (comparada con `step.route`). */
  getRoute: () => string;
  navigate: (route: string) => void;
  /** Avisa de cada cambio de ruta; devuelve la función para dejar de escuchar. */
  onRouteChange: (listener: () => void) => () => void;
  /** Dentro del portafolio los avisos se colocan arriba (visibles al llegar al iframe). */
  embedded?: boolean;
  defaultTemplate?: TemplateId;
  /** Ruta → recorrido contextual que se propone primero en el centro. */
  contextOf?: (route: string) => string | undefined;
  storage?: Storage | null;
};

export type LabGuide = {
  engine: OnboardingEngine;
  openCenter: () => void;
  openEditor: () => void;
  start: (tourId: string) => void;
  getPrefs: () => LabOnboardingPrefs;
  setPrefs: (prefs: LabOnboardingPrefs) => void;
  destroy: () => void;
};

export const GUIDE_TAG = "pf-lab-guide";

const CSS = `
:host { all: initial; font-family: var(--font-sans, system-ui, sans-serif); color: var(--color-foreground, var(--color-text, #111)); }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; }
.launch { position: fixed; z-index: 2147482000; right: 1rem; bottom: 1rem; display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; padding: 0 1rem;
  border-radius: 999px; border: 1px solid var(--color-border-strong, #999); background: var(--color-surface, #fff); box-shadow: var(--shadow-md, 0 4px 16px rgb(0 0 0 / .15));
  cursor: pointer; font-size: .875rem; font-weight: 600; }
.launch:hover { background: var(--color-surface-2, #f3f3f3); }
:host([data-top]) .launch { top: auto; bottom: 1rem; }
.toast { position: fixed; z-index: 2147482001; right: 1rem; bottom: 4.5rem; width: min(24rem, calc(100vw - 2rem)); padding: 1rem; border-radius: var(--radius-md, 12px);
  border: 1px solid var(--color-border, #ddd); background: var(--color-surface, #fff); box-shadow: var(--shadow-lg, 0 10px 40px rgb(0 0 0 / .2)); display: grid; gap: .4rem; }
:host([data-top]) .toast { top: .75rem; bottom: auto; }
.toast[hidden], dialog:not([open]) { display: none; }
.t { margin: 0; font-weight: 700; font-size: .9375rem; }
.m { margin: 0; font-size: .8125rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); line-height: 1.45; }
.row { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .35rem; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: .35rem; min-height: 2.5rem; padding: 0 .9rem; border-radius: var(--radius-sm, 8px); border: 1px solid var(--color-border-strong, #999);
  background: var(--color-surface, #fff); cursor: pointer; font-size: .8125rem; font-weight: 500; }
.btn:hover:not(:disabled) { background: var(--color-surface-2, #f3f3f3); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.primary { background: var(--color-foreground, var(--color-text, #111)); border-color: var(--color-foreground, var(--color-text, #111)); color: var(--color-background, #fff); }
.primary:hover:not(:disabled) { background: var(--color-foreground, var(--color-text, #111)); opacity: .9; }
:is(.btn, .launch, .x):focus-visible { outline: 2px solid var(--color-ring, #2563eb); outline-offset: 2px; }
dialog { border: 1px solid var(--color-border, #ddd); border-radius: var(--radius-lg, 16px); padding: 0; background: var(--color-background, #fff); color: var(--color-foreground, var(--color-text, #111));
  box-shadow: var(--shadow-lg, 0 10px 40px rgb(0 0 0 / .25)); width: min(42rem, calc(100vw - 1.5rem)); max-height: calc(100dvh - 1.5rem); }
dialog.full { width: min(84rem, calc(100vw - 1.5rem)); height: calc(100dvh - 1.5rem); }
dialog::backdrop { background: rgb(0 0 0 / .35); }
.shell { display: flex; flex-direction: column; max-height: calc(100dvh - 1.5rem); height: 100%; }
header { display: flex; gap: .75rem; align-items: flex-start; padding: 1rem 1.25rem; border-bottom: 1px solid var(--color-border, #ddd); }
header h2 { margin: 0; font-size: 1.125rem; }
.body { overflow: auto; padding: 1rem 1.25rem; min-height: 0; flex: 1; overscroll-behavior: contain; }
footer { display: flex; flex-wrap: wrap; gap: .5rem; padding: .75rem 1.25rem; border-top: 1px solid var(--color-border, #ddd); }
.x { margin-left: auto; display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: var(--radius-sm, 8px); border: 0; background: transparent; cursor: pointer; font-size: 1.25rem; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
li.card { border: 1px solid var(--color-border, #ddd); border-radius: var(--radius-md, 12px); padding: .85rem; display: grid; gap: .35rem; background: var(--color-surface, #fff); }
.chip { display: inline-flex; padding: .05rem .5rem; border-radius: 999px; border: 1px solid var(--color-border, #ddd); font-family: var(--font-mono, monospace); font-size: .6875rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); margin-left: .35rem; }
.chip.on { border-color: var(--color-brand, var(--color-primary, #2563eb)); color: var(--color-foreground, var(--color-text, #111)); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: no-preference) { .toast { animation: rise .2s ease-out; } @keyframes rise { from { opacity: 0; transform: translateY(8px); } } }
:host-context([data-reduce-motion="always"]) .toast, :host-context([data-motion="off"]) .toast { animation: none; }
`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function safeStorage(s: Storage | null | undefined): Storage | null {
  if (s !== undefined) return s;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Monta el kit en `document.body`. Idempotente por laboratorio: un segundo montaje reemplaza al primero. */
export function mountLabGuide(o: LabGuideOptions): LabGuide {
  defineTourElement();
  const storage = safeStorage(o.storage);
  const read = (k: string) => {
    try {
      const raw = storage?.getItem(k);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  };
  const write = (k: string, v: unknown) => {
    try {
      storage?.setItem(k, JSON.stringify(v));
    } catch {
      /* sin almacenamiento: vale para esta sesión */
    }
  };

  const defaults = defaultLabPrefs(o.defaultTemplate ?? "spotlight");
  let prefs = coerceLabPrefs(read(labPrefsKey(o.lab)), o.tours, defaults);
  const engine = createOnboardingEngine(
    o.tours,
    { load: () => read(labProgressKey(o.lab)), save: (p) => write(labProgressKey(o.lab), serializeProgress(p)) },
    () => ({ viewportWidth: window.innerWidth }),
    { customize: () => prefs.tours },
  );

  document.querySelectorAll(`${GUIDE_TAG}[data-lab="${o.lab}"]`).forEach((n) => n.remove());
  const host = document.createElement(GUIDE_TAG);
  host.dataset["lab"] = o.lab;
  if (o.embedded) host.toggleAttribute("data-top", true);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${CSS}</style>
<button class="launch" type="button" aria-haspopup="dialog">◎ Recorridos</button>
<aside class="toast" hidden aria-live="polite"></aside>
<dialog class="center" aria-labelledby="ct"><div class="shell"><header><h2 id="ct">Recorridos guiados</h2><button class="x" type="button" data-close>×<span class="sr">Cerrar</span></button></header>
<div class="body"><p class="m" style="margin-bottom:.75rem">Cada recorrido lleva a las pantallas que explica y señala el elemento concreto. Puedes cerrarlo en cualquier paso y continuar después.</p><ul></ul></div>
<footer><button class="btn" type="button" data-edit>Personalizar onboarding</button><button class="btn" type="button" data-reset style="margin-left:auto">Restablecer progreso</button></footer></div></dialog>
<dialog class="editor full" aria-labelledby="et"><div class="shell"><header><h2 id="et">Editor del onboarding</h2><button class="x" type="button" data-close>×<span class="sr">Cerrar</span></button></header><div class="body"></div></div></dialog>`;
  document.body.append(host);

  const $ = <T extends Element>(s: string) => root.querySelector(s) as T;
  const launch = $<HTMLButtonElement>(".launch");
  const toast = $<HTMLElement>(".toast");
  const center = $<HTMLDialogElement>("dialog.center");
  const editorDialog = $<HTMLDialogElement>("dialog.editor");
  launch.setAttribute("aria-label", `Recorridos guiados de ${o.labName}`);

  const tourEl = document.createElement(TOUR_TAG) as TourElement;
  tourEl.dataset["testid"] = "tour";
  document.body.append(tourEl);

  let notice: { kind: "paused" | "done"; tourId: string } | null = null;
  let expected: string | null = null;
  let lastStepKey = "";

  const setPrefs = (next: LabOnboardingPrefs) => {
    prefs = coerceLabPrefs(serializeLabPrefs(next), o.tours, defaults);
    write(labPrefsKey(o.lab), serializeLabPrefs(prefs));
    engine.refresh();
    render();
  };

  const closeDialogs = () => {
    if (center.open) center.close();
    if (editorDialog.open) editorDialog.close();
  };
  const start = (id: string, resume = false) => {
    closeDialogs();
    notice = null;
    if (resume) engine.resume(id);
    else engine.restart(id);
    if (o.embedded) document.documentElement.scrollIntoView?.({ block: "start" });
  };

  function renderToast() {
    const st = engine.getState();
    const intro = engine.tour(o.introTour);
    if (st.active) {
      toast.hidden = true;
      return;
    }
    if (notice) {
      const t = engine.tour(notice.tourId);
      const paused = notice.kind === "paused";
      const step = st.paused[notice.tourId] ?? 0;
      toast.setAttribute("data-testid", "tour-notice");
      toast.innerHTML = `<p class="t">${paused ? "Recorrido en pausa" : "Recorrido completado"}</p><p class="m">${
        paused ? `«${esc(t?.title ?? "")}» se quedó en el paso ${step + 1}. Puedes continuarlo ahora o desde «Recorridos».` : `Has terminado «${esc(t?.title ?? "")}». Hay más recorridos en «Recorridos».`
      }</p><div class="row">${paused ? `<button class="btn primary" type="button" data-resume>Continuar</button>` : `<button class="btn primary" type="button" data-center>Ver recorridos</button>`}<button class="btn" type="button" data-dismiss-notice>Cerrar aviso</button></div>`;
      toast.hidden = false;
      return;
    }
    if (!st.dismissed && prefs.autoStart && intro) {
      toast.setAttribute("data-testid", "tour-invite");
      toast.innerHTML = `<p class="t">¿Primera vez en ${esc(o.labName)}?</p><p class="m">${esc(intro.title)}: ${intro.steps.length} pasos, unos ${intro.minutes} minutos. Puedes cerrarlo y continuar cuando quieras.</p><div class="row"><button class="btn primary" type="button" data-start-intro>Empezar recorrido</button><button class="btn" type="button" data-not-now>Ahora no</button></div>`;
      toast.hidden = false;
      return;
    }
    toast.hidden = true;
  }

  function renderCenter() {
    if (!center.open) return;
    const st = engine.getState();
    const ctx = o.contextOf?.(o.getRoute());
    const list = [...o.tours].sort((a, b) => Number(b.id === ctx) - Number(a.id === ctx));
    $<HTMLUListElement>("dialog.center ul").innerHTML = list
      .map((base) => {
        const t = engine.tour(base.id) ?? base;
        const paused = st.paused[base.id];
        const done = st.completed.includes(base.id);
        const total = t.steps.length;
        return `<li class="card" data-tour-item="${esc(base.id)}"><p class="t">${esc(t.title)}${base.id === ctx ? `<span class="chip on">Esta sección</span>` : ""}${done ? `<span class="chip">Completado</span>` : ""}${
          paused !== undefined ? `<span class="chip">En pausa · paso ${Math.min(paused + 1, total)} de ${total}</span>` : ""
        }</p><p class="m">${esc(t.description)} · ${total} pasos · ~${t.minutes} min</p><div class="row">${
          paused !== undefined ? `<button class="btn primary" type="button" data-resume-id="${esc(base.id)}" ${total ? "" : "disabled"}>Continuar</button>` : ""
        }<button class="btn ${paused === undefined ? "primary" : ""}" type="button" data-start-id="${esc(base.id)}" ${total ? "" : "disabled"} aria-label="${done || paused !== undefined ? "Empezar de nuevo" : "Empezar"}: ${esc(t.title)}">${
          done || paused !== undefined ? "Empezar de nuevo" : "Empezar"
        }</button></div></li>`;
      })
      .join("");
  }

  function renderTour() {
    const cur = engine.currentStep();
    const key = cur ? `${cur.tour.id}:${cur.index}:${cur.step.route}` : "";
    if (key !== lastStepKey) {
      lastStepKey = key;
      expected = cur ? cur.step.route : null;
      if (cur && cur.step.route !== o.getRoute()) o.navigate(cur.step.route);
    }
    tourEl.appearance = resolveAppearance(prefs.template, prefs.overrides[prefs.template]);
    const onRoute = cur !== null && cur.step.route === o.getRoute();
    const view = cur && onRoute ? { tourTitle: cur.tour.title, step: cur.step, index: cur.index, total: cur.total, stepTitles: cur.tour.steps.map((s) => s.title) } : null;
    if (JSON.stringify(view) !== JSON.stringify(tourEl.view)) tourEl.view = view;
  }

  function render() {
    renderTour();
    renderToast();
    renderCenter();
  }

  const unsubEngine = engine.subscribe(render);
  const unsubRoute = o.onRouteChange(() => {
    const cur = engine.currentStep();
    if (cur && expected !== null && o.getRoute() !== expected) {
      notice = { kind: "paused", tourId: cur.tour.id };
      engine.pause();
    }
    render();
  });

  const onTourEvent = (e: Event) => {
    const cur = engine.currentStep();
    switch (e.type) {
      case "tour-next":
        engine.next();
        if (cur && !engine.getState().active) notice = { kind: "done", tourId: cur.tour.id };
        break;
      case "tour-prev":
        engine.prev();
        break;
      case "tour-goto":
        engine.goTo((e as CustomEvent<number>).detail);
        break;
      case "tour-close":
        if (cur) notice = { kind: "paused", tourId: cur.tour.id };
        engine.pause();
        break;
      case "tour-skip":
        notice = null;
        engine.skip();
        break;
    }
    render();
  };
  const tourEvents = ["tour-next", "tour-prev", "tour-goto", "tour-close", "tour-skip"];
  tourEvents.forEach((t) => tourEl.addEventListener(t, onTourEvent));

  let editorEl: TourEditorElement | null = null;
  const openEditor = () => {
    if (center.open) center.close();
    defineTourEditorElement();
    const body = $<HTMLElement>("dialog.editor .body");
    if (!editorEl) {
      editorEl = document.createElement(EDITOR_TAG) as TourEditorElement;
      editorEl.labName = o.labName;
      editorEl.defaults = defaults;
      editorEl.tours = o.tours;
      editorEl.addEventListener("editor-change", (e) => setPrefs((e as CustomEvent<LabOnboardingPrefs>).detail));
      editorEl.addEventListener("editor-try", (e) => {
        const id = (e as CustomEvent<string>).detail;
        editorDialog.close();
        requestAnimationFrame(() => start(id));
      });
      body.append(editorEl);
    }
    editorEl.prefs = prefs;
    editorDialog.showModal();
  };
  const openCenter = () => {
    if (!center.open) center.showModal();
    renderCenter();
  };

  const onClick = (e: Event) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!t) return;
    if (t === launch) return openCenter();
    if (t.hasAttribute("data-close")) return (t.closest("dialog") as HTMLDialogElement).close();
    if (t.hasAttribute("data-edit")) return openEditor();
    if (t.hasAttribute("data-reset")) {
      engine.reset();
      notice = null;
      return render();
    }
    if (t.hasAttribute("data-start-intro")) return start(o.introTour);
    if (t.hasAttribute("data-not-now")) return engine.dismiss();
    if (t.hasAttribute("data-dismiss-notice")) {
      notice = null;
      return render();
    }
    if (t.hasAttribute("data-center")) {
      notice = null;
      render();
      return openCenter();
    }
    if (t.hasAttribute("data-resume") && notice) return start(notice.tourId, true);
    const sid = t.getAttribute("data-start-id");
    if (sid) return start(sid);
    const rid = t.getAttribute("data-resume-id");
    if (rid) return start(rid, true);
  };
  root.addEventListener("click", onClick);
  // Clic en el fondo cierra los diálogos.
  [center, editorDialog].forEach((d) => d.addEventListener("click", (e) => e.target === d && d.close()));
  // El foco vuelve al lanzador al cerrar.
  [center, editorDialog].forEach((d) => d.addEventListener("close", () => launch.focus({ preventScroll: true })));

  render();

  return {
    engine,
    openCenter,
    openEditor,
    start: (id) => start(id),
    getPrefs: () => prefs,
    setPrefs,
    destroy() {
      unsubEngine();
      unsubRoute();
      tourEvents.forEach((t) => tourEl.removeEventListener(t, onTourEvent));
      root.removeEventListener("click", onClick);
      tourEl.remove();
      host.remove();
    },
  };
}
