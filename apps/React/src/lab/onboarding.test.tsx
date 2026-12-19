import { LAB_ROUTE, labPrefsKey, labProgressKey, tourErrors } from "@portfolio/onboarding";
import type { TourElement } from "@portfolio/onboarding/dom";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { HostProvider } from "../host/HostProvider";
import { pathOf, resolve } from "./manifest";
import { engine, getPrefs, LAB_ID, setPrefs, DEFAULT_PREFS, updatePrefs } from "./onboarding/store";
import { coerceOverride, labSettings } from "./settings/store";
import { INTRO_TOUR, LAB_TOURS } from "./tours";

/* Todo el código fuente del laboratorio, como texto: las anclas de los recorridos deben existir. */
const SOURCES = Object.values(import.meta.glob("../**/*.tsx", { query: "?raw", import: "default", eager: true }) as Record<string, string>).join("\n");

describe("recorridos del laboratorio (contenido)", () => {
  it("cumplen el esquema y cada paso apunta a una ruta canónica que existe", () => {
    expect(LAB_TOURS.length).toBe(9);
    for (const tour of LAB_TOURS) {
      expect(tourErrors(tour, { route: LAB_ROUTE }), tour.id).toEqual([]);
      for (const step of tour.steps) {
        const r = resolve(step.route);
        expect(r.kind, `${tour.id}/${step.id}`).not.toBe("not-found");
        expect(pathOf(r), `${tour.id}/${step.id} no es canónica`).toBe(step.route);
      }
    }
  });

  it("cada ancla (data-tour, id o aria-label) está en el código del laboratorio", () => {
    const missing: string[] = [];
    for (const tour of LAB_TOURS) {
      for (const step of tour.steps) {
        if (!step.target) continue;
        for (const sel of step.target.split(",").map((s) => s.trim())) {
          const tourAttr = /^\[data-tour='([^']+)'\]$/.exec(sel);
          const id = /^#([a-z0-9-]+)$/.exec(sel);
          const label = /^\[aria-label='([^']+)'\]$/.exec(sel);
          const found = tourAttr
            ? SOURCES.includes(`data-tour="${tourAttr[1]}"`) || SOURCES.includes(`tour="${tourAttr[1]}"`)
            : id
              ? SOURCES.includes(`id="${id[1]}"`)
              : label
                ? SOURCES.includes(`"${label[1]}"`)
                : false;
          if (!found) missing.push(`${tour.id}/${step.id}: ${sel}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("hay un recorrido contextual por cada área declarada y el inicial no tiene contexto", () => {
    const contexts = LAB_TOURS.map((t) => t.context).filter(Boolean);
    expect(new Set(contexts).size).toBe(contexts.length);
    expect(LAB_TOURS.find((t) => t.id === INTRO_TOUR)?.context).toBeUndefined();
  });
});

describe("configuración propia de React", () => {
  beforeEach(() => {
    labSettings.setScope("persistent");
    labSettings.reset();
    labSettings.setInherited("light", "ivory", undefined, undefined, false);
  });

  it("hereda, sobrescribe, informa qué está personalizado y vuelve a heredar", () => {
    const root = document.documentElement;
    labSettings.setInherited("dark", "ivory", undefined, { ...labSettings.get().inherited.appearance, density: "spacious" }, true);
    expect(labSettings.get().effective.theme).toBe("dark");
    expect(root.dataset["density"]).toBe("spacious");
    expect(labSettings.get().effective.overridden).toEqual([]);

    labSettings.setAppearance("density", "compact");
    labSettings.setTheme("light");
    labSettings.setSurface("filled");
    expect(root.dataset["density"]).toBe("compact");
    expect(root.dataset["labSurface"]).toBe("filled");
    expect(labSettings.get().effective.theme).toBe("light");
    expect(labSettings.get().effective.overridden).toEqual(expect.arrayContaining(["theme", "density", "surface"]));

    // Un cambio en el host no pisa lo personalizado en React…
    labSettings.setInherited("dark", "ivory", undefined, { ...labSettings.get().inherited.appearance, density: "comfortable" }, true);
    expect(labSettings.get().effective.theme).toBe("light");
    expect(root.dataset["density"]).toBe("compact");
    // …y al heredar de nuevo se toma el valor del host.
    labSettings.setAppearance("density", undefined);
    expect(root.dataset["density"]).toBe("comfortable");
  });

  it("persiste en localStorage o sólo en la sesión, y tolera datos corruptos", () => {
    labSettings.setTheme("dark");
    const stored = JSON.parse(localStorage.getItem("portfolio-lab-settings:react") ?? "null");
    expect(stored).toEqual({ v: 1, scope: "persistent", override: { theme: "dark" } });

    labSettings.setScope("session");
    expect(JSON.parse(localStorage.getItem("portfolio-lab-settings:react") ?? "null")).toEqual({ v: 1, scope: "session" });
    expect(JSON.parse(sessionStorage.getItem("portfolio-lab-settings:react") ?? "null")).toEqual({ theme: "dark" });

    expect(coerceOverride({ theme: "neon", palette: "ivory", surface: "x", appearance: { density: "compact", radius: 7 } })).toEqual({
      palette: "ivory",
      appearance: { density: "compact" },
    });
    expect(coerceOverride("basura")).toEqual({});
  });

  it("restaurar la apariencia no toca el onboarding", () => {
    updatePrefs({ template: "terminal" });
    labSettings.setTheme("dark");
    labSettings.reset();
    expect(getPrefs().template).toBe("terminal");
    expect(labSettings.get().override).toEqual({});
    setPrefs(DEFAULT_PREFS);
  });
});

describe("onboarding en el shell", () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });
  beforeEach(() => {
    engine.reset();
    setPrefs(DEFAULT_PREFS);
  });
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  const renderLab = () =>
    render(
      <HostProvider>
        <App />
      </HostProvider>,
    );
  const tourEl = () => document.querySelector<TourElement>("[data-testid='tour']");

  it("invita en la primera visita sin bloquear y recuerda «Ahora no»", async () => {
    const user = userEvent.setup();
    renderLab();
    const invite = await screen.findByTestId("tour-invite");
    // No es modal: el resto del laboratorio sigue operativo.
    expect(screen.getByRole("navigation", { name: "Mapa del laboratorio" })).toBeTruthy();
    await user.click(within(invite).getByRole("button", { name: "Ahora no" }));
    expect(screen.queryByTestId("tour-invite")).toBeNull();
    expect(JSON.parse(localStorage.getItem(labProgressKey(LAB_ID)) ?? "{}").dismissed).toBe(true);
  });

  it("recorre, pausa al cerrar, continúa en el mismo paso y navega a la ruta de cada paso", async () => {
    const user = userEvent.setup();
    renderLab();
    await user.click(within(await screen.findByTestId("tour-invite")).getByRole("button", { name: /Empezar recorrido/ }));
    await waitFor(() => expect(tourEl()?.view?.index).toBe(0));
    const el = tourEl()!;
    expect(el.view?.tourTitle).toBe(engine.tour(INTRO_TOUR)?.title);

    // Avanzar hasta el primer paso que está en otra ruta: el laboratorio navega hasta allí.
    const steps = engine.tour(INTRO_TOUR)!.steps;
    const away = steps.findIndex((s) => s.route !== "");
    for (let i = 0; i < away; i++) act(() => void el.dispatchEvent(new CustomEvent("tour-next")));
    await waitFor(() => expect(window.location.hash).toBe(`#/${steps[away]!.route}`));
    await waitFor(() => expect(el.view?.index).toBe(away));

    // Cerrar = pausa (no se pierde) y aviso con «Continuar».
    act(() => void el.dispatchEvent(new CustomEvent("tour-close")));
    expect(engine.getState().paused[INTRO_TOUR]).toBe(away);
    const notice = await screen.findByTestId("tour-notice");
    expect(el.view).toBeNull();
    await user.click(within(notice).getByRole("button", { name: /Continuar/ }));
    await waitFor(() => expect(el.view?.index).toBe(away));
  });

  it("si el visitante navega por su cuenta, el recorrido se pausa", async () => {
    renderLab();
    act(() => void engine.start(INTRO_TOUR));
    await waitFor(() => expect(tourEl()?.view?.index).toBe(0));
    act(() => {
      window.location.hash = "#/forms";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    await screen.findByTestId("tour-notice");
    expect(engine.getState().active).toBeNull();
    expect(engine.getState().paused[INTRO_TOUR]).toBe(0);
  });

  it("el centro de recorridos muestra el estado y el contextual del área primero", async () => {
    const user = userEvent.setup();
    window.location.hash = "#/forms";
    renderLab();
    await screen.findByRole("heading", { level: 1 });
    await user.click(screen.getByRole("button", { name: /Ayuda/ }));
    await user.click(screen.getByRole("button", { name: /Todos los recorridos/ }));
    const dialog = await screen.findByRole("dialog", { name: "Recorridos guiados" });
    const items = within(dialog).getAllByRole("listitem").filter((li) => li.hasAttribute("data-tour-item"));
    expect(items.length).toBe(LAB_TOURS.length);
    const formsTour = LAB_TOURS.find((t) => t.context === "forms")!;
    expect(items[0]!.getAttribute("data-tour-item")).toBe(formsTour.id);
    expect(within(items[0]!).getByText("Esta área")).toBeTruthy();
  });

  it("los pasos desactivados en el editor desaparecen del recorrido", () => {
    const intro = LAB_TOURS.find((t) => t.id === INTRO_TOUR)!;
    const first = intro.steps[0]!;
    setPrefs({ ...getPrefs(), tours: { [INTRO_TOUR]: { steps: { [first.id]: { enabled: false } } } } });
    expect(engine.tour(INTRO_TOUR)!.steps.map((s) => s.id)).not.toContain(first.id);
    expect(JSON.parse(localStorage.getItem(labPrefsKey(LAB_ID)) ?? "{}").tours[INTRO_TOUR].steps[first.id].enabled).toBe(false);
  });
});
