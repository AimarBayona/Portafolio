// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { GUIDE_TAG, mountLabGuide, type LabGuide } from "./kit";
import { labPrefsKey, labProgressKey } from "./appearance";
import type { Tour } from "./schema";

const TOURS: Tour[] = [
  {
    id: "intro",
    audience: "lab",
    title: "Primeros pasos",
    description: "Recorrido inicial",
    minutes: 2,
    steps: [
      { id: "a", route: "overview", title: "Inicio", body: "a" },
      { id: "b", route: "signals", title: "Signals", body: "b" },
    ],
  },
  { id: "forms", audience: "lab", title: "Formularios", description: "Validación", minutes: 1, context: "forms", steps: [{ id: "f", route: "forms", title: "F", body: "f" }] },
];

let route = "overview";
let listeners: (() => void)[] = [];
let guide: LabGuide | null = null;

function mount(embedded = false) {
  guide = mountLabGuide({
    lab: "test",
    labName: "Lab de prueba",
    tours: TOURS,
    introTour: "intro",
    getRoute: () => route,
    navigate: (r) => {
      route = r;
      listeners.forEach((l) => l());
    },
    onRouteChange: (l) => {
      listeners.push(l);
      return () => (listeners = listeners.filter((x) => x !== l));
    },
    contextOf: (r) => (r === "forms" ? "forms" : undefined),
    embedded,
  });
  return guide;
}
const shadow = () => document.querySelector(GUIDE_TAG)!.shadowRoot!;
const click = (sel: string) => (shadow().querySelector(sel) as HTMLButtonElement).click();
const userNavigates = (r: string) => {
  route = r;
  listeners.forEach((l) => l());
};

beforeAll(() => {
  // jsdom no implementa los diálogos modales.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  guide?.destroy();
  guide = null;
  localStorage.clear();
  route = "overview";
  listeners = [];
});

describe("kit de onboarding para laboratorios", () => {
  it("monta un lanzador accesible y una invitación que no inicia el recorrido sola", () => {
    const g = mount();
    expect(shadow().querySelector(".launch")?.getAttribute("aria-label")).toBe("Recorridos guiados de Lab de prueba");
    const toast = shadow().querySelector<HTMLElement>(".toast")!;
    expect(toast.hidden).toBe(false);
    expect(toast.dataset["testid"]).toBe("tour-invite");
    expect(g.engine.getState().active).toBeNull();
  });

  it("«Ahora no» descarta la invitación y se recuerda", () => {
    mount();
    click("[data-not-now]");
    expect(shadow().querySelector<HTMLElement>(".toast")!.hidden).toBe(true);
    guide!.destroy();
    mount();
    expect(shadow().querySelector<HTMLElement>(".toast")!.hidden).toBe(true);
    expect(localStorage.getItem(labProgressKey("test"))).toContain("dismissed");
  });

  it("al avanzar navega a la ruta de cada paso y al terminar avisa", () => {
    const g = mount();
    click("[data-start-intro]");
    expect(g.engine.currentStep()?.step.id).toBe("a");
    const tour = document.querySelector("pf-tour") as HTMLElement & { view: unknown };
    expect(tour.view).not.toBeNull();
    tour.dispatchEvent(new Event("tour-next"));
    expect(route).toBe("signals");
    tour.dispatchEvent(new Event("tour-next"));
    expect(g.engine.getState().active).toBeNull();
    expect(g.engine.getState().completed).toContain("intro");
    expect(shadow().querySelector<HTMLElement>(".toast")!.dataset["testid"]).toBe("tour-notice");
  });

  it("si el visitante navega por su cuenta, el recorrido se pausa y puede continuarse", () => {
    const g = mount();
    click("[data-start-intro]");
    (document.querySelector("pf-tour") as HTMLElement).dispatchEvent(new Event("tour-next"));
    userNavigates("rxjs");
    expect(g.engine.getState().active).toBeNull();
    expect(g.engine.getState().paused["intro"]).toBe(1);
    click("[data-resume]");
    expect(g.engine.currentStep()?.step.id).toBe("b");
    expect(route).toBe("signals");
  });

  it("el centro propone primero el recorrido de la sección actual", () => {
    route = "forms";
    const g = mount();
    g.openCenter();
    const items = [...shadow().querySelectorAll<HTMLElement>("[data-tour-item]")].map((n) => n.dataset["tourItem"]);
    expect(items).toEqual(["forms", "intro"]);
    click("[data-start-id='forms']");
    expect(g.engine.currentStep()?.tour.id).toBe("forms");
    expect((shadow().querySelector("dialog.center") as HTMLDialogElement).open).toBe(false);
  });

  it("las preferencias se guardan con clave propia del laboratorio", () => {
    const g = mount();
    g.setPrefs({ ...g.getPrefs(), template: "terminal" });
    expect(JSON.parse(localStorage.getItem(labPrefsKey("test"))!).template).toBe("terminal");
  });

  it("embebido, los avisos se colocan arriba; destroy limpia el DOM", () => {
    const g = mount(true);
    expect(document.querySelector(GUIDE_TAG)!.hasAttribute("data-top")).toBe(true);
    g.destroy();
    guide = null;
    expect(document.querySelector(GUIDE_TAG)).toBeNull();
    expect(document.querySelector("pf-tour")).toBeNull();
  });
});
