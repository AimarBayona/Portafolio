import {
  APPEARANCE_CONTROLS,
  CONTROL_GROUPS,
  resolveAppearance,
  TEMPLATE_IDS,
  TEMPLATES,
  type AppearanceControl,
  type LabOnboardingPrefs,
  type TemplateId,
  type TourAppearance,
} from "./appearance";
import { customizeTour, editableSteps, moveStep, setStepOverride } from "./customize";
import { defineTourElement, TOUR_TAG, type TourElement } from "./renderer";
import type { Tour } from "./schema";

/**
 * <pf-tour-editor>: editor del onboarding de un laboratorio. Edita una copia de las
 * preferencias y emite `editor-change` (detail: LabOnboardingPrefs) en cada cambio; quien lo
 * usa decide cómo persistir. `editor-try` (detail: id del recorrido) pide probarlo de verdad.
 *
 * La vista previa es el mismo <pf-tour> que verá el visitante, dibujado dentro de una maqueta
 * del laboratorio con los textos reales del paso seleccionado.
 */
export type TourEditorElement = HTMLElement & {
  tours: readonly Tour[];
  prefs: LabOnboardingPrefs;
  defaults: LabOnboardingPrefs;
  labName: string;
};

export const EDITOR_TAG = "pf-tour-editor";

const STYLE = `
:host { display: block; color: var(--color-foreground, var(--color-text, #14161f)); font: inherit; --acc: var(--color-brand, #149eca); }
* { box-sizing: border-box; }
.ed { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 900px) { .ed { grid-template-columns: minmax(20rem, 26rem) minmax(0, 1fr); align-items: start; } .pv { position: sticky; top: 0; } }
.tabs { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--color-border, #ddd); margin-bottom: 0.75rem; }
.tabs button { all: unset; cursor: pointer; padding: 0.6rem 0.75rem; font-size: 0.875rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); border-bottom: 2px solid transparent; margin-bottom: -1px; }
.tabs button[aria-selected="true"] { color: var(--color-foreground, var(--color-text, #111)); border-color: var(--acc); font-weight: 600; }
.tabs button:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, .tpl:focus-within { outline: 2px solid var(--acc); outline-offset: 2px; }
[role="tabpanel"][hidden] { display: none; }
.tpls { display: grid; gap: 0.5rem; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); }
.tpl { position: relative; display: grid; gap: 0.35rem; padding: 0.7rem; border: 1px solid var(--color-border, #ddd); border-radius: var(--radius-md, 10px); background: var(--color-surface, #fff); cursor: pointer; }
.tpl:has(input:checked) { border-color: var(--acc); box-shadow: 0 0 0 1px var(--acc); }
.tpl input { position: absolute; opacity: 0; inset: 0; cursor: pointer; margin: 0; }
.tpl b { font-size: 0.9rem; }
.tpl span { font-size: 0.78rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); line-height: 1.4; }
.tpl svg { width: 100%; height: auto; border-radius: 6px; background: var(--color-surface-2, #f3f3f3); }
fieldset { border: 0; padding: 0; margin: 0 0 1rem; display: grid; gap: 0.6rem; }
legend { font-family: var(--font-mono, ui-monospace, monospace); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-subtle-foreground, #777); margin-bottom: 0.4rem; padding: 0; }
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.25rem 0.5rem; align-items: center; }
.row label { font-size: 0.85rem; display: flex; align-items: center; gap: 0.4rem; }
.row .mod { width: 0.45rem; height: 0.45rem; border-radius: 99px; background: var(--acc); }
.row .ctl { grid-column: 1 / -1; display: flex; gap: 0.5rem; align-items: center; }
.row output { font-family: var(--font-mono, ui-monospace, monospace); font-size: 0.75rem; min-width: 3.5rem; text-align: right; color: var(--color-muted-foreground, var(--color-text-muted, #555)); }
select, input[type="text"], textarea { font: inherit; font-size: 0.875rem; width: 100%; min-height: 2.5rem; padding: 0.4rem 0.6rem; border-radius: var(--radius-sm, 6px); border: 1px solid var(--color-border-strong, #bbb); background: var(--color-surface, #fff); color: inherit; }
textarea { min-height: 4.5rem; resize: vertical; line-height: 1.45; }
input[type="range"] { flex: 1; accent-color: var(--acc); min-height: 2rem; }
input[type="color"] { width: 3rem; height: 2.25rem; padding: 0.15rem; border: 1px solid var(--color-border-strong, #bbb); border-radius: var(--radius-sm, 6px); background: var(--color-surface, #fff); }
.btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-height: 2.25rem; padding: 0 0.75rem; border-radius: var(--radius-sm, 6px); border: 1px solid var(--color-border-strong, #bbb); font-size: 0.8125rem; background: var(--color-surface, #fff); }
.btn:hover:not([disabled]) { background: var(--color-surface-2, #f3f3f3); }
.btn[disabled] { opacity: 0.45; cursor: default; }
.btn.primary { background: var(--acc); border-color: var(--acc); color: var(--color-brand-contrast, #0b1320); font-weight: 600; }
.btn.link { border-color: transparent; padding: 0 0.4rem; min-height: 1.9rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); }
.btn.warn { color: var(--color-danger, #b42318); }
.foot { display: flex; flex-wrap: wrap; gap: 0.5rem; padding-top: 0.75rem; margin-top: 0.75rem; border-top: 1px solid var(--color-border, #ddd); }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.step { display: grid; gap: 0.45rem; padding: 0.7rem; border: 1px solid var(--color-border, #ddd); border-radius: var(--radius-md, 10px); background: var(--color-surface, #fff); }
.step[data-off] { opacity: 0.6; background: transparent; border-style: dashed; }
.step[data-current] { border-color: var(--acc); }
.step-head { display: flex; align-items: center; gap: 0.5rem; }
.step-head .n { font-family: var(--font-mono, ui-monospace, monospace); font-size: 0.75rem; color: var(--color-subtle-foreground, #777); min-width: 1.6rem; }
.step-head label { display: flex; align-items: center; gap: 0.35rem; font-size: 0.8rem; margin-right: auto; }
.step-head .where { font-family: var(--font-mono, ui-monospace, monospace); font-size: 0.7rem; color: var(--color-subtle-foreground, #777); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 10rem; }
.step .lbl { font-size: 0.75rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); }
.edited { font-size: 0.7rem; color: var(--acc); font-weight: 600; }
.pv { display: grid; gap: 0.5rem; }
.pv-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; font-size: 0.8125rem; }
.pv-head .grow { flex: 1; color: var(--color-muted-foreground, var(--color-text-muted, #555)); }
.stage { position: relative; overflow: hidden; height: clamp(24rem, 62vh, 34rem); border: 1px solid var(--color-border, #ddd); border-radius: var(--radius-lg, 14px); background: var(--color-background, #faf8f3); container-type: inline-size; }
.mock { position: absolute; inset: 0; display: grid; grid-template-rows: 2.6rem minmax(0, 1fr); font-size: 0.7rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); }
.m-top { display: flex; align-items: center; gap: 0.5rem; padding: 0 0.75rem; border-bottom: 1px solid var(--color-border, #ddd); }
.m-top .logo { width: 1.3rem; height: 1.3rem; border-radius: 5px; background: var(--acc); }
.m-top .crumbs { flex: 1; } .m-top .pill { padding: 0.3rem 0.6rem; border: 1px solid var(--color-border, #ddd); border-radius: 6px; }
.m-body { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); min-height: 0; }
.m-side { border-right: 1px solid var(--color-border, #ddd); padding: 0.75rem; display: grid; align-content: start; gap: 0.45rem; }
.m-side i, .m-main i { display: block; height: 0.5rem; border-radius: 4px; background: var(--color-border, #e3e3e3); }
.m-main { padding: 0.9rem; display: grid; gap: 0.7rem; align-content: start; }
.m-main .h { height: 0.9rem; width: 55%; background: var(--color-border-strong, #ccc); }
.m-grid { display: grid; grid-template-columns: 3fr 2fr; gap: 0.6rem; }
.m-box { border: 1px solid var(--color-border, #ddd); border-radius: 8px; background: var(--color-surface, #fff); padding: 0.6rem; display: grid; gap: 0.4rem; min-height: 6.5rem; }
[data-mock-target] { outline: 1px dashed color-mix(in srgb, var(--acc) 60%, transparent); outline-offset: 2px; }
@container (max-width: 34rem) { .m-body { grid-template-columns: minmax(0, 1fr); } .m-side { display: none; } .m-grid { grid-template-columns: 1fr; } }
.empty { font-size: 0.85rem; color: var(--color-muted-foreground, var(--color-text-muted, #555)); padding: 0.5rem 0; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

/** Esquema visual de cada plantilla (anclaje y overlay), para reconocerlas sin leer. */
function schematic(id: TemplateId): string {
  const a = TEMPLATES[id].appearance;
  const dim = a.overlay !== "none" ? `<rect width="120" height="64" fill="currentColor" opacity="${a.overlayOpacity / 200}"/>` : "";
  const target = `<rect x="14" y="14" width="40" height="18" rx="3" fill="none" stroke="var(--acc)" stroke-width="${a.highlight === "none" ? 0 : 1.5}" ${a.highlight === "spotlight" ? 'fill="var(--color-surface,#fff)"' : ""}/>`;
  const card =
    a.anchor === "dock" ? `<rect x="8" y="44" width="104" height="16" rx="2" fill="${a.surface === "inverse" ? "#1b1f2a" : "var(--color-surface,#fff)"}" stroke="currentColor" stroke-opacity=".3"/>`
    : a.anchor === "corner" ? `<rect x="74" y="36" width="40" height="22" rx="4" fill="var(--color-surface,#fff)" stroke="currentColor" stroke-opacity=".3"/>`
    : a.anchor === "center" ? `<rect x="22" y="10" width="76" height="44" rx="6" fill="var(--color-surface,#fff)" stroke="currentColor" stroke-opacity=".3"/><line x1="44" y1="14" x2="44" y2="50" stroke="currentColor" stroke-opacity=".25"/>`
    : `<rect x="14" y="36" width="${a.width > 340 ? 54 : 44}" height="20" rx="${a.radius / 3}" fill="var(--color-surface,#fff)" fill-opacity="${a.opacity / 100}" stroke="currentColor" stroke-opacity=".3"/>`;
  return `<svg viewBox="0 0 120 64" aria-hidden="true" style="color:var(--color-foreground, var(--color-text, #111))">${dim}${a.anchor === "center" ? "" : target}${card}</svg>`;
}

/** Región de la maqueta que corresponde al elemento real del paso. */
function regionOf(selector?: string): string | null {
  if (!selector) return null;
  if (/search|crumb|help|settings|topbar|tours/.test(selector)) return /crumb/.test(selector) ? "crumbs" : "tool";
  if (/map|nav|sidebar/.test(selector)) return "side";
  if (/inspector|state|aside/.test(selector)) return "aside";
  return "main";
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

export function defineTourEditorElement(): void {
  if (typeof customElements === "undefined" || customElements.get(EDITOR_TAG)) return;
  defineTourElement();

  class PfTourEditor extends HTMLElement implements TourEditorElement {
    #tours: readonly Tour[] = [];
    #prefs!: LabOnboardingPrefs;
    #defaults!: LabOnboardingPrefs;
    #labName = "Laboratorio";
    #root: ShadowRoot;
    #tab = "template";
    #tourId = "";
    #pvStep = 0;
    #confirmReset = false;
    #built = false;

    constructor() {
      super();
      this.#root = this.attachShadow({ mode: "open" });
    }

    get tours() { return this.#tours; }
    set tours(t: readonly Tour[]) { this.#tours = t; this.#tourId ||= t[0]?.id ?? ""; this.#refresh(true); }
    get prefs() { return this.#prefs; }
    set prefs(p: LabOnboardingPrefs) { this.#prefs = p; this.#refresh(false); }
    get defaults() { return this.#defaults; }
    set defaults(p: LabOnboardingPrefs) { this.#defaults = p; }
    get labName() { return this.#labName; }
    set labName(n: string) { this.#labName = n; }

    connectedCallback() { this.#refresh(true); }

    #q<T extends Element = HTMLElement>(s: string): T { return this.#root.querySelector(s) as unknown as T; }

    #emit(next: LabOnboardingPrefs) {
      this.#prefs = next;
      this.dispatchEvent(new CustomEvent("editor-change", { detail: next, bubbles: true, composed: true }));
      this.#refresh(false);
    }

    get #appearance(): TourAppearance {
      return resolveAppearance(this.#prefs.template, this.#prefs.overrides[this.#prefs.template]);
    }

    #build() {
      const groups = CONTROL_GROUPS.map((g) => {
        const rows = APPEARANCE_CONTROLS.filter((c) => c.group === g.id).map((c) => this.#controlHtml(c)).join("");
        return `<fieldset><legend>${g.label}</legend>${rows}</fieldset>`;
      }).join("");
      this.#root.innerHTML = `<style>${STYLE}</style>
<div class="ed">
  <div class="controls">
    <div class="tabs" role="tablist" aria-label="Secciones del editor">
      <button role="tab" id="tab-template" aria-controls="p-template" data-tab="template">Plantilla</button>
      <button role="tab" id="tab-look" aria-controls="p-look" data-tab="look">Apariencia</button>
      <button role="tab" id="tab-steps" aria-controls="p-steps" data-tab="steps">Pasos</button>
    </div>
    <div role="tabpanel" id="p-template" aria-labelledby="tab-template" tabindex="0">
      <div class="tpls" role="radiogroup" aria-label="Plantilla del recorrido">
        ${TEMPLATE_IDS.map((id) => `<label class="tpl">${schematic(id)}<input type="radio" name="tpl" value="${id}"><b>${TEMPLATES[id].label}</b><span>${esc(TEMPLATES[id].summary)}</span></label>`).join("")}
      </div>
    </div>
    <div role="tabpanel" id="p-look" aria-labelledby="tab-look" tabindex="0">${groups}</div>
    <div role="tabpanel" id="p-steps" aria-labelledby="tab-steps" tabindex="0">
      <div class="row"><label for="tour-select">Recorrido</label><div class="ctl"><select id="tour-select"></select></div></div>
      <div class="row"><label for="tour-title">Título del recorrido</label><div class="ctl"><input type="text" id="tour-title" maxlength="80"></div></div>
      <div class="row" style="margin-bottom:.75rem"><label for="tour-desc">Descripción</label><div class="ctl"><input type="text" id="tour-desc" maxlength="200"></div></div>
      <p class="empty" id="steps-summary" aria-live="polite"></p>
      <ol class="steps" id="steps"></ol>
    </div>
    <div class="foot">
      <button class="btn" type="button" id="reset-template">Restaurar plantilla</button>
      <button class="btn warn" type="button" id="reset-all">Restaurar valores predeterminados</button>
      <button class="btn primary" type="button" id="try">Probar en el laboratorio</button>
    </div>
  </div>
  <section class="pv" aria-label="Vista previa">
    <div class="pv-head">
      <span class="grow" id="pv-label"></span>
      <button class="btn" type="button" id="pv-prev" aria-label="Paso anterior en la vista previa">◀</button>
      <button class="btn" type="button" id="pv-next" aria-label="Paso siguiente en la vista previa">▶</button>
    </div>
    <div class="stage" id="stage">
      <div class="mock" aria-hidden="true">
        <div class="m-top"><span class="logo"></span><span class="crumbs" data-region="crumbs">${esc(this.#labName)} › Área › Demo</span><span class="pill" data-region="tool">Buscar · Ayuda · Ajustes</span></div>
        <div class="m-body">
          <div class="m-side" data-region="side"><i style="width:80%"></i><i></i><i style="width:60%"></i><i style="width:70%"></i><i></i><i style="width:50%"></i></div>
          <div class="m-main"><i class="h"></i><i style="width:85%"></i>
            <div class="m-grid"><div class="m-box" data-region="main"><i style="width:40%"></i><i></i><i style="width:70%"></i></div><div class="m-box" data-region="aside"><i style="width:50%"></i><i></i><i style="width:65%"></i></div></div>
            <i style="width:70%"></i><i style="width:45%"></i>
          </div>
        </div>
      </div>
    </div>
    <p class="sr" id="pv-sr"></p>
  </section>
</div>`;
      const preview = document.createElement(TOUR_TAG) as TourElement;
      preview.preview = true;
      this.#q("#stage").append(preview);
      preview.stage = this.#q<HTMLElement>("#stage");
      // En la vista previa los botones de la tarjeta recorren los pasos: se comporta como en el laboratorio.
      preview.addEventListener("tour-next", (e) => { e.stopPropagation(); this.#movePreview(1); });
      preview.addEventListener("tour-prev", (e) => { e.stopPropagation(); this.#movePreview(-1); });
      preview.addEventListener("tour-goto", (e) => { e.stopPropagation(); this.#pvStep = (e as CustomEvent<number>).detail; this.#refresh(false); });
      preview.addEventListener("tour-close", (e) => e.stopPropagation());
      preview.addEventListener("tour-skip", (e) => e.stopPropagation());
      this.#wire();
      this.#built = true;
    }

    #controlHtml(c: AppearanceControl) {
      const id = `c-${c.key}`;
      const input =
        c.type === "select" ? `<select id="${id}" data-key="${c.key}">${c.options.map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join("")}</select>`
        : c.type === "range" ? `<input type="range" id="${id}" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}"><output for="${id}" data-out="${c.key}"></output>`
        : `<input type="color" id="${id}" data-key="${c.key}"><button class="btn link" type="button" data-inherit="${c.key}">Usar el de la marca</button>`;
      return `<div class="row" data-row="${c.key}"><label for="${id}"><span class="mod" hidden aria-hidden="true"></span>${esc(c.label)}<span class="sr" data-mod-sr="${c.key}"></span></label><button class="btn link" type="button" data-reset="${c.key}" aria-label="Restaurar «${esc(c.label)}» al valor de la plantilla">Restaurar</button><div class="ctl">${input}</div></div>`;
    }

    #setOverride(key: keyof TourAppearance, value: unknown) {
      const t = this.#prefs.template;
      const base = TEMPLATES[t].appearance;
      const current = { ...this.#prefs.overrides[t] } as Record<string, unknown>;
      if (value === undefined || value === base[key]) delete current[key];
      else current[key] = value;
      const overrides = { ...this.#prefs.overrides, [t]: current };
      if (!Object.keys(current).length) delete overrides[t];
      this.#emit({ ...this.#prefs, overrides });
    }

    #wire() {
      const tabs = [...this.#root.querySelectorAll<HTMLButtonElement>("[role=tab]")];
      tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => { this.#tab = tab.dataset["tab"]!; this.#refresh(false); });
        tab.addEventListener("keydown", (e) => {
          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          const next = tabs[(i + d + tabs.length) % tabs.length]!;
          this.#tab = next.dataset["tab"]!;
          this.#refresh(false);
          next.focus();
        });
      });
      this.#root.querySelectorAll<HTMLInputElement>("input[name=tpl]").forEach((r) =>
        r.addEventListener("change", () => this.#emit({ ...this.#prefs, template: r.value as TemplateId })),
      );
      for (const c of APPEARANCE_CONTROLS) {
        const el = this.#q<HTMLInputElement>(`[data-key="${c.key}"]`);
        el.addEventListener("input", () => this.#setOverride(c.key, c.type === "range" ? Number(el.value) : el.value));
      }
      this.#root.querySelectorAll<HTMLButtonElement>("[data-reset]").forEach((b) => b.addEventListener("click", () => this.#setOverride(b.dataset["reset"] as keyof TourAppearance, undefined)));
      this.#root.querySelectorAll<HTMLButtonElement>("[data-inherit]").forEach((b) => b.addEventListener("click", () => this.#setOverride("accent", "")));
      this.#q("#reset-template").addEventListener("click", () => {
        const overrides = { ...this.#prefs.overrides };
        delete overrides[this.#prefs.template];
        this.#emit({ ...this.#prefs, overrides });
      });
      this.#q("#reset-all").addEventListener("click", () => {
        if (!this.#confirmReset) {
          this.#confirmReset = true;
          this.#refresh(false);
          return;
        }
        this.#confirmReset = false;
        this.#pvStep = 0;
        this.#emit(structuredClone(this.#defaults));
        this.#refresh(true);
      });
      this.#q("#try").addEventListener("click", () => this.dispatchEvent(new CustomEvent("editor-try", { detail: this.#tourId, bubbles: true, composed: true })));
      this.#q("#pv-prev").addEventListener("click", () => this.#movePreview(-1));
      this.#q("#pv-next").addEventListener("click", () => this.#movePreview(1));
      const select = this.#q<HTMLSelectElement>("#tour-select");
      select.addEventListener("change", () => { this.#tourId = select.value; this.#pvStep = 0; this.#refresh(true); });
      const tourText = (field: "title" | "description", el: HTMLInputElement) =>
        el.addEventListener("input", () => {
          const tour = this.#tour;
          if (!tour) return;
          const custom = { ...this.#prefs.tours[tour.id] };
          const original = field === "title" ? tour.title : tour.description;
          if (el.value.trim() && el.value !== original) custom[field] = el.value;
          else delete custom[field];
          this.#emit({ ...this.#prefs, tours: { ...this.#prefs.tours, [tour.id]: custom } });
        });
      tourText("title", this.#q<HTMLInputElement>("#tour-title"));
      tourText("description", this.#q<HTMLInputElement>("#tour-desc"));

      // Lista de pasos: delegación (se reconstruye al cambiar el orden o el recorrido).
      const list = this.#q("#steps");
      list.addEventListener("input", (e) => {
        const el = e.target as HTMLInputElement;
        const id = el.closest<HTMLElement>("[data-step]")?.dataset["step"];
        const field = el.dataset["field"] as "title" | "body" | "hint" | "enabled" | undefined;
        const tour = this.#tour;
        if (!id || !field || !tour) return;
        const patch = field === "enabled" ? { enabled: el.checked } : { [field]: el.value };
        this.#emit({ ...this.#prefs, tours: { ...this.#prefs.tours, [tour.id]: setStepOverride(tour, this.#prefs.tours[tour.id], id, patch) } });
        if (field === "enabled") this.#refresh(true, `[data-step="${id}"] [data-field="enabled"]`);
      });
      list.addEventListener("click", (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-act]");
        const id = b?.closest<HTMLElement>("[data-step]")?.dataset["step"];
        const tour = this.#tour;
        if (!b || !id || !tour) return;
        const act = b.dataset["act"]!;
        const custom = this.#prefs.tours[tour.id];
        if (act === "up" || act === "down") {
          this.#emit({ ...this.#prefs, tours: { ...this.#prefs.tours, [tour.id]: moveStep(tour, custom, id, act === "up" ? -1 : 1) } });
          this.#refresh(true, `[data-step="${id}"] [data-act="${act}"]`);
        } else if (act === "restore") {
          this.#emit({ ...this.#prefs, tours: { ...this.#prefs.tours, [tour.id]: setStepOverride(tour, custom, id, { title: undefined, body: undefined, hint: undefined }) } });
          const s = tour.steps.find((x) => x.id === id)!;
          const step = this.#q(`[data-step="${id}"]`);
          (step.querySelector("[data-field=title]") as HTMLInputElement).value = s.title;
          (step.querySelector("[data-field=body]") as HTMLTextAreaElement).value = s.body;
          (step.querySelector("[data-field=hint]") as HTMLInputElement).value = s.hint ?? "";
          this.#refresh(false);
        } else if (act === "preview") {
          const visible = customizeTour(tour, custom).steps.findIndex((s) => s.id === id);
          if (visible >= 0) this.#pvStep = visible;
          this.#refresh(false);
        }
      });
    }

    get #tour(): Tour | null {
      return this.#tours.find((t) => t.id === this.#tourId) ?? null;
    }

    #movePreview(d: number) {
      const tour = this.#tour;
      if (!tour) return;
      const total = customizeTour(tour, this.#prefs.tours[tour.id]).steps.length;
      this.#pvStep = Math.min(Math.max(0, this.#pvStep + d), Math.max(0, total - 1));
      this.#refresh(false);
    }

    #renderSteps(focus?: string) {
      const tour = this.#tour;
      const list = this.#q("#steps");
      if (!tour) {
        list.innerHTML = "";
        return;
      }
      const steps = editableSteps(tour, this.#prefs.tours[tour.id]);
      list.innerHTML = steps
        .map(
          (s, i) => `<li class="step" data-step="${s.id}"${s.enabled ? "" : " data-off"}>
  <div class="step-head">
    <span class="n">${String(i + 1).padStart(2, "0")}</span>
    <label><input type="checkbox" data-field="enabled"${s.enabled ? " checked" : ""}> Activo</label>
    ${s.edited ? '<span class="edited">Editado</span>' : ""}
    <span class="where" title="${esc(s.route || "inicio")}">#/${esc(s.route)}</span>
    <button class="btn link" type="button" data-act="up" aria-label="Subir «${esc(s.title)}»"${i === 0 ? " disabled" : ""}>▲</button>
    <button class="btn link" type="button" data-act="down" aria-label="Bajar «${esc(s.title)}»"${i === steps.length - 1 ? " disabled" : ""}>▼</button>
  </div>
  <label class="lbl">Título<input type="text" data-field="title" maxlength="80" value="${esc(s.title)}"></label>
  <label class="lbl">Texto<textarea data-field="body" maxlength="400">${esc(s.body)}</textarea></label>
  <label class="lbl">Indicación (qué probar)<input type="text" data-field="hint" maxlength="160" value="${esc(s.hint ?? "")}"></label>
  <div><button class="btn link" type="button" data-act="preview"${s.enabled ? "" : " disabled"}>Ver en la vista previa</button>${s.edited ? '<button class="btn link" type="button" data-act="restore">Restaurar textos</button>' : ""}</div>
</li>`,
        )
        .join("");
      if (focus) (this.#root.querySelector(focus) as HTMLElement | null)?.focus();
    }

    #refresh(structural: boolean, focus?: string) {
      if (!this.isConnected || !this.#prefs || !this.#tours.length) return;
      if (!this.#built) {
        this.#build();
        structural = true;
      }
      const prefs = this.#prefs;
      const appearance = this.#appearance;
      const overrides = prefs.overrides[prefs.template] ?? {};

      this.#root.querySelectorAll<HTMLButtonElement>("[role=tab]").forEach((t) => {
        const on = t.dataset["tab"] === this.#tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      this.#root.querySelectorAll<HTMLElement>("[role=tabpanel]").forEach((p) => (p.hidden = p.id !== `p-${this.#tab}`));
      this.#root.querySelectorAll<HTMLInputElement>("input[name=tpl]").forEach((r) => (r.checked = r.value === prefs.template));

      for (const c of APPEARANCE_CONTROLS) {
        const el = this.#q<HTMLInputElement>(`[data-key="${c.key}"]`);
        const value = appearance[c.key];
        const shown = c.type === "color" ? String(value || "#149eca") : String(value);
        if (el !== this.#root.activeElement && el.value !== shown) el.value = shown;
        const out = this.#root.querySelector(`[data-out="${c.key}"]`);
        if (out && c.type === "range") out.textContent = `${value}${c.unit}`;
        const modified = c.key in overrides;
        const row = this.#q(`[data-row="${c.key}"]`);
        (row.querySelector(".mod") as HTMLElement).hidden = !modified;
        (row.querySelector("[data-reset]") as HTMLButtonElement).disabled = !modified;
        row.querySelector(`[data-mod-sr="${c.key}"]`)!.textContent = modified ? " (personalizado)" : "";
      }
      this.#q<HTMLButtonElement>("#reset-template").disabled = !Object.keys(overrides).length;
      this.#q("#reset-all").textContent = this.#confirmReset ? "¿Seguro? Pulsa otra vez para restaurar todo" : "Restaurar valores predeterminados";

      const select = this.#q<HTMLSelectElement>("#tour-select");
      if (structural) {
        select.innerHTML = this.#tours.map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join("");
        this.#renderSteps(focus);
      }
      select.value = this.#tourId;
      const tour = this.#tour;
      if (!tour) return;
      const custom = prefs.tours[tour.id];
      const shownTour = customizeTour(tour, custom);
      const titleEl = this.#q<HTMLInputElement>("#tour-title");
      const descEl = this.#q<HTMLInputElement>("#tour-desc");
      if (titleEl !== this.#root.activeElement) titleEl.value = shownTour.title;
      if (descEl !== this.#root.activeElement) descEl.value = shownTour.description;
      const active = shownTour.steps.length;
      this.#q("#steps-summary").textContent = `${active} de ${tour.steps.length} pasos activos${active === 0 ? ": el recorrido no se podrá iniciar hasta activar al menos uno." : "."}`;
      this.#root.querySelectorAll<HTMLElement>("[data-step]").forEach((li) => li.toggleAttribute("data-current", shownTour.steps[this.#pvStep]?.id === li.dataset["step"]));

      // Vista previa
      const preview = this.#q<TourElement>(TOUR_TAG);
      this.#pvStep = Math.min(this.#pvStep, Math.max(0, active - 1));
      const step = shownTour.steps[this.#pvStep];
      this.#root.querySelectorAll("[data-mock-target]").forEach((el) => el.removeAttribute("data-mock-target"));
      const region = regionOf(step?.target);
      if (region) this.#root.querySelector(`[data-region="${region}"]`)?.setAttribute("data-mock-target", "");
      preview.appearance = appearance;
      preview.view = step
        ? {
            tourTitle: shownTour.title,
            step: { ...step, ...(region ? { target: "[data-mock-target]" } : { target: undefined }) },
            index: this.#pvStep,
            total: active,
            stepTitles: shownTour.steps.map((s) => s.title),
          }
        : null;
      this.#q("#pv-label").textContent = step ? `Vista previa · ${TEMPLATES[prefs.template].label} · paso ${this.#pvStep + 1} de ${active}` : "Sin pasos activos en este recorrido";
      this.#q<HTMLButtonElement>("#pv-prev").disabled = this.#pvStep === 0;
      this.#q<HTMLButtonElement>("#pv-next").disabled = this.#pvStep >= active - 1;
      this.#q<HTMLButtonElement>("#try").disabled = active === 0;
    }
  }

  customElements.define(EDITOR_TAG, PfTourEditor);
}
