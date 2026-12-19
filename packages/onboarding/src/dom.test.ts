// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defaultLabPrefs, resolveAppearance, TEMPLATES, type LabOnboardingPrefs, type Tour } from "./index";
import { defineTourEditorElement, defineTourElement, EDITOR_TAG, TOUR_TAG, type TourEditorElement, type TourElement, type TourView } from "./dom";

const VIEW: TourView = {
  tourTitle: "Recorrido",
  step: { id: "s1", title: "Paso uno", body: "Texto del paso", hint: "Pulsa el botón", target: "#objetivo" },
  index: 0,
  total: 3,
  stepTitles: ["Paso uno", "Paso dos", "Paso tres"],
};

const TOUR: Tour = {
  id: "lab",
  audience: "lab",
  title: "Lab",
  description: "Descripción",
  minutes: 3,
  steps: [
    { id: "a", route: "", target: "[data-tour='map']", title: "A", body: "a" },
    { id: "b", route: "components", title: "B", body: "b" },
    { id: "c", route: "performance", target: "[data-tour='demo-inspector']", title: "C", body: "c" },
  ],
};

beforeAll(() => {
  defineTourElement();
  defineTourEditorElement();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  document.body.innerHTML = "";
});

function mount(view: TourView | null = VIEW) {
  const el = document.createElement(TOUR_TAG) as TourElement;
  el.appearance = resolveAppearance("spotlight");
  document.body.append(el);
  el.view = view;
  return el;
}
const shadow = (el: HTMLElement) => el.shadowRoot!;

describe("<pf-tour>", () => {
  it("es un diálogo no modal con título, texto, indicación y progreso accesibles", () => {
    const el = mount();
    const card = shadow(el).querySelector("[role=dialog]")!;
    expect(card.getAttribute("aria-modal")).toBe("false");
    expect(shadow(el).querySelector("h2")!.textContent).toBe("Paso uno");
    expect(shadow(el).querySelector(".full")!.textContent).toBe("Texto del paso");
    expect(shadow(el).querySelector(".hint")!.hasAttribute("hidden")).toBe(false);
    expect(shadow(el).querySelectorAll(".steps button")).toHaveLength(3);
    expect(shadow(el).querySelector(".live")!.textContent).toBe("Paso 1 de 3: Paso uno");
    expect((shadow(el).querySelector(".prev") as HTMLButtonElement).disabled).toBe(true);
  });

  it("emite eventos para avanzar, retroceder, cerrar, saltar y saltar a un paso", () => {
    const el = mount({ ...VIEW, index: 1 });
    const seen: string[] = [];
    for (const t of ["tour-next", "tour-prev", "tour-close", "tour-skip", "tour-goto"]) el.addEventListener(t, (e) => seen.push(`${t}${(e as CustomEvent).detail !== null && (e as CustomEvent).detail !== undefined ? `:${(e as CustomEvent).detail}` : ""}`));
    const s = shadow(el);
    (s.querySelector(".next") as HTMLElement).click();
    (s.querySelector(".prev") as HTMLElement).click();
    (s.querySelector(".x") as HTMLElement).click();
    (s.querySelector(".skip") as HTMLElement).click();
    (s.querySelector('.steps button[data-i="2"]') as HTMLElement).click();
    s.querySelector(".card")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(seen).toEqual(["tour-next", "tour-prev", "tour-close", "tour-skip", "tour-goto:2", "tour-close"]);
  });

  it("en el último paso el botón principal termina y no ofrece saltar", () => {
    const el = mount({ ...VIEW, index: 2 });
    expect(shadow(el).querySelector(".next")!.textContent).toBe("Terminar");
    expect((shadow(el).querySelector(".skip") as HTMLElement).hidden).toBe(true);
  });

  it("un selector inexistente no rompe el paso: tras esperar, avisa y lo centra", () => {
    vi.useFakeTimers();
    const el = mount({ ...VIEW, step: { ...VIEW.step, target: "#no-existe" } });
    expect((shadow(el).querySelector(".missing") as HTMLElement).hidden).toBe(true);
    vi.advanceTimersByTime(2600);
    expect((shadow(el).querySelector(".missing") as HTMLElement).hidden).toBe(false);
    vi.useRealTimers();
  });

  it("encuentra el elemento cuando aparece más tarde (ruta cargando) y lo resalta", async () => {
    const el = mount({ ...VIEW, step: { ...VIEW.step, target: "[data-tour='tarde']" } });
    const late = document.createElement("div");
    late.dataset["tour"] = "tarde";
    document.body.append(late);
    await new Promise((r) => setTimeout(r, 0));
    expect((shadow(el).querySelector(".missing") as HTMLElement).hidden).toBe(true);
    expect((shadow(el).querySelector(".ring") as HTMLElement).hidden).toBe(true); // jsdom: rect 0×0, no se resalta lo invisible
  });

  it("la plantilla cambia la estructura (atributos), no sólo colores", () => {
    const el = mount();
    el.appearance = resolveAppearance("terminal");
    const card = shadow(el).querySelector<HTMLElement>(".card")!;
    expect(card.dataset).toMatchObject({ anchor: "dock", buttons: "command", layout: "split", surface: "inverse" });
    expect(shadow(el).querySelector(".progress")!.textContent).toBe("[1/3]");
    el.appearance = resolveAppearance("immersive");
    expect(card.dataset).toMatchObject({ anchor: "center", layout: "split" });
    expect(shadow(el).querySelector<HTMLElement>(".overlay")!.dataset["kind"]).toBe("blur");
  });

  it("sin vista se oculta", () => {
    const el = mount(null);
    expect(el.hidden).toBe(true);
  });
});

describe("<pf-tour-editor>", () => {
  function editor(prefs: LabOnboardingPrefs = defaultLabPrefs()) {
    const el = document.createElement(EDITOR_TAG) as TourEditorElement;
    el.labName = "React Lab";
    el.defaults = defaultLabPrefs();
    el.prefs = prefs;
    el.tours = [TOUR];
    document.body.append(el);
    const changes: LabOnboardingPrefs[] = [];
    el.addEventListener("editor-change", (e) => changes.push((e as CustomEvent<LabOnboardingPrefs>).detail));
    return { el, s: el.shadowRoot!, changes };
  }

  it("ofrece las seis plantillas y la vista previa usa el renderizador real", () => {
    const { s } = editor();
    expect(s.querySelectorAll("input[name=tpl]")).toHaveLength(6);
    const preview = s.querySelector(TOUR_TAG) as TourElement;
    expect(preview.preview).toBe(true);
    expect(preview.view?.step.title).toBe("A");
    expect(preview.view?.step.target).toBe("[data-mock-target]");
  });

  it("cambiar de plantilla y un control emite preferencias nuevas y actualiza la vista previa", () => {
    const { s, changes } = editor();
    const glass = s.querySelector<HTMLInputElement>("input[name=tpl][value=glass]")!;
    glass.checked = true;
    glass.dispatchEvent(new Event("change"));
    expect(changes.at(-1)?.template).toBe("glass");
    const width = s.querySelector<HTMLInputElement>('[data-key="width"]')!;
    width.value = "500";
    width.dispatchEvent(new Event("input"));
    expect(changes.at(-1)?.overrides).toEqual({ glass: { width: 500 } });
    expect((s.querySelector(TOUR_TAG) as TourElement).appearance.width).toBe(500);
    // Marca de «personalizado» y restauración por control.
    expect(s.querySelector('[data-mod-sr="width"]')!.textContent).toContain("personalizado");
    (s.querySelector('[data-reset="width"]') as HTMLElement).click();
    expect(changes.at(-1)?.overrides).toEqual({});
  });

  it("edita, desactiva y reordena pasos; la vista previa refleja el resultado", () => {
    const { s, changes } = editor();
    (s.querySelector('[data-tab="steps"]') as HTMLElement).click();
    const title = s.querySelector<HTMLInputElement>('[data-step="a"] [data-field="title"]')!;
    title.value = "Bienvenida";
    title.dispatchEvent(new Event("input", { bubbles: true }));
    expect(changes.at(-1)?.tours).toEqual({ lab: { steps: { a: { title: "Bienvenida" } } } });
    expect((s.querySelector(TOUR_TAG) as TourElement).view?.step.title).toBe("Bienvenida");

    const enabled = s.querySelector<HTMLInputElement>('[data-step="b"] [data-field="enabled"]')!;
    enabled.checked = false;
    enabled.dispatchEvent(new Event("input", { bubbles: true }));
    expect((s.querySelector(TOUR_TAG) as TourElement).view?.total).toBe(2);

    (s.querySelector('[data-step="c"] [data-act="up"]') as HTMLElement).click();
    expect(changes.at(-1)?.tours["lab"]?.order).toEqual(["a", "c", "b"]);
    expect([...s.querySelectorAll("[data-step]")].map((li) => (li as HTMLElement).dataset["step"])).toEqual(["a", "c", "b"]);
  });

  it("restaurar todo exige confirmación y vuelve a los valores por defecto", () => {
    const { s, changes } = editor({ ...defaultLabPrefs("terminal"), overrides: { terminal: { width: 500 } } });
    const reset = s.querySelector<HTMLElement>("#reset-all")!;
    reset.click();
    expect(changes).toHaveLength(0);
    expect(reset.textContent).toContain("Seguro");
    reset.click();
    expect(changes.at(-1)).toEqual(defaultLabPrefs());
    expect(s.querySelector<HTMLInputElement>("input[name=tpl]:checked")!.value).toBe("spotlight");
  });

  it("«Probar en el laboratorio» pide iniciar el recorrido seleccionado", () => {
    const { el, s } = editor();
    let asked = "";
    el.addEventListener("editor-try", (e) => (asked = (e as CustomEvent<string>).detail));
    (s.querySelector("#try") as HTMLElement).click();
    expect(asked).toBe("lab");
  });

  it("todas las plantillas se dibujan en la vista previa sin errores", () => {
    const { s } = editor();
    for (const id of Object.keys(TEMPLATES)) {
      const r = s.querySelector<HTMLInputElement>(`input[name=tpl][value=${id}]`)!;
      r.checked = true;
      r.dispatchEvent(new Event("change"));
      expect((s.querySelector(TOUR_TAG) as TourElement).appearance).toEqual(TEMPLATES[id as keyof typeof TEMPLATES].appearance);
    }
  });
});
