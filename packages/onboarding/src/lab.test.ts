import { describe, expect, it } from "vitest";
import {
  APPEARANCE_CONTROLS,
  coerceCustomizations,
  coerceLabPrefs,
  createOnboardingEngine,
  customizeTour,
  defaultLabPrefs,
  editableSteps,
  isAppearanceValue,
  LAB_ROUTE,
  moveStep,
  resolveAppearance,
  serializeLabPrefs,
  serializeProgress,
  setStepOverride,
  TEMPLATE_IDS,
  TEMPLATES,
  tourErrors,
  type Customizations,
  type OnboardingProgress,
  type Tour,
} from "./index";

function memory(initial: unknown = null) {
  let saved: unknown = initial;
  return { load: () => saved, save: (p: OnboardingProgress) => void (saved = serializeProgress(p)), read: () => saved };
}

const TOUR: Tour = {
  id: "lab",
  audience: "lab",
  title: "Lab",
  description: "d",
  minutes: 3,
  steps: [
    { id: "a", route: "", title: "A", body: "a" },
    { id: "b", route: "components", title: "B", body: "b", hint: "Pulsa algo" },
    { id: "c", route: "performance/bench", title: "C", body: "c" },
  ],
};
const ctx = () => ({ viewportWidth: 1280 });

describe("esquema de laboratorio", () => {
  it("acepta rutas internas (inicio vacío) y rechaza rutas del host u hostiles", () => {
    expect(tourErrors(TOUR, { route: LAB_ROUTE })).toEqual([]);
    expect(tourErrors({ ...TOUR, steps: [{ id: "x", route: "/lab", title: "x", body: "x" }] }, { route: LAB_ROUTE })).toHaveLength(1);
    expect(tourErrors({ ...TOUR, steps: [{ id: "x", route: "a/../b", title: "x", body: "x" }] }, { route: LAB_ROUTE })).toHaveLength(1);
  });
});

describe("motor: pausa, reanudación y reinicio", () => {
  it("pausa en el paso actual, lo persiste y lo reanuda", () => {
    const store = memory();
    const engine = createOnboardingEngine([TOUR], store, ctx);
    engine.start("lab");
    engine.next();
    engine.pause();
    expect(engine.getState().paused).toEqual({ lab: 1 });
    expect(store.read()).toMatchObject({ v: 2, paused: { lab: 1 } });

    // Otra sesión: el progreso se recupera y se continúa en el mismo paso.
    const again = createOnboardingEngine([TOUR], memory(store.read()), ctx);
    expect(again.resume("lab")).toBe(true);
    expect(again.currentStep()?.step.id).toBe("b");
    expect(again.getState().paused).toEqual({});
  });

  it("un recorrido en curso se guarda como pausado (recarga a mitad)", () => {
    const store = memory();
    const engine = createOnboardingEngine([TOUR], store, ctx);
    engine.start("lab");
    engine.next();
    engine.next();
    expect(store.read()).toMatchObject({ paused: { lab: 2 } });
  });

  it("reiniciar empieza de cero; completar limpia la pausa; saltar abandona", () => {
    const engine = createOnboardingEngine([TOUR], memory(), ctx);
    engine.start("lab");
    engine.next();
    engine.pause();
    engine.restart("lab");
    expect(engine.currentStep()?.index).toBe(0);
    engine.goTo(2);
    engine.next();
    expect(engine.getState()).toMatchObject({ active: null, completed: ["lab"], paused: {} });
    engine.start("lab");
    engine.skip();
    expect(engine.getState().paused).toEqual({});
  });

  it("empezar otro recorrido pausa el actual", () => {
    const other: Tour = { ...TOUR, id: "other" };
    const engine = createOnboardingEngine([TOUR, other], memory(), ctx);
    engine.start("lab");
    engine.next();
    engine.start("other");
    expect(engine.getState().paused).toEqual({ lab: 1 });
  });

  it("lee el progreso v1 que guardó el host", () => {
    const engine = createOnboardingEngine([TOUR], memory({ v: 1, completed: ["lab"], dismissed: true }), ctx);
    expect(engine.getState()).toEqual({ active: null, completed: ["lab"], dismissed: true, paused: {} });
  });

  it("descarta pausas corruptas o de recorridos que ya no existen", () => {
    const engine = createOnboardingEngine([TOUR], memory({ v: 2, completed: [], dismissed: false, paused: { lab: -1, gone: 1 } }), ctx);
    expect(engine.getState().paused).toEqual({});
  });
});

describe("personalización de pasos", () => {
  it("ordena, desactiva y cambia textos sin tocar el contenido original", () => {
    let custom = setStepOverride(TOUR, undefined, "b", { title: "Nuevo B", enabled: false });
    custom = moveStep(TOUR, custom, "c", -1);
    expect(editableSteps(TOUR, custom).map((s) => [s.id, s.enabled, s.edited])).toEqual([
      ["a", true, false],
      ["c", true, false],
      ["b", false, true],
    ]);
    expect(customizeTour(TOUR, custom).steps.map((s) => s.id)).toEqual(["a", "c"]);
    expect(TOUR.steps[1]!.title).toBe("B");
  });

  it("volver al valor original elimina la diferencia (sin rastros vacíos)", () => {
    let custom = setStepOverride(TOUR, undefined, "a", { title: "X" });
    custom = setStepOverride(TOUR, custom, "a", { title: "A" });
    expect(custom).toEqual({});
    custom = moveStep(TOUR, moveStep(TOUR, undefined, "a", 1), "a", -1);
    expect(custom).toEqual({});
  });

  it("el motor aplica la personalización vigente y se ajusta con refresh", () => {
    let customs: Customizations = {};
    const engine = createOnboardingEngine([TOUR], memory(), ctx, { customize: () => customs });
    engine.start("lab");
    engine.goTo(2);
    customs = { lab: setStepOverride(TOUR, undefined, "c", { enabled: false }) };
    engine.refresh();
    expect(engine.currentStep()).toMatchObject({ index: 1, total: 2 });
    customs = { lab: { steps: { a: { enabled: false }, b: { enabled: false }, c: { enabled: false } } } };
    engine.refresh();
    expect(engine.getState().active).toBeNull();
    expect(engine.start("lab")).toBe(false);
  });

  it("la lectura tolerante descarta pasos, recorridos y textos inválidos", () => {
    const raw = { lab: { order: ["c", "zz", 3], steps: { a: { title: "x".repeat(500), enabled: false }, zz: { title: "y" } } }, gone: { title: "t" } };
    expect(coerceCustomizations(raw, [TOUR])).toEqual({ lab: { order: ["c"], steps: { a: { enabled: false } } } });
    expect(coerceCustomizations("basura", [TOUR])).toEqual({});
  });
});

describe("apariencia y plantillas", () => {
  it("las seis plantillas son válidas según el esquema de controles", () => {
    expect(TEMPLATE_IDS).toHaveLength(6);
    for (const id of TEMPLATE_IDS) {
      for (const control of APPEARANCE_CONTROLS) expect(isAppearanceValue(control.key, TEMPLATES[id].appearance[control.key]), `${id}.${control.key}`).toBe(true);
    }
  });

  it("las plantillas difieren en su estrategia, no sólo en el color", () => {
    const strategy = (id: (typeof TEMPLATE_IDS)[number]) => {
      const a = TEMPLATES[id].appearance;
      return [a.anchor, a.overlay, a.highlight, a.progress, a.animation, a.layout].join("|");
    };
    expect(new Set(TEMPLATE_IDS.map(strategy)).size).toBe(6);
  });

  it("los ajustes se guardan como diferencia y se validan", () => {
    const a = resolveAppearance("minimal", { width: 420, radius: 999 as number, accent: "red", shadow: "soft" });
    expect(a.width).toBe(420);
    expect(a.radius).toBe(TEMPLATES.minimal.appearance.radius);
    expect(a.accent).toBe("");
  });
});

describe("preferencias del laboratorio (persistencia versionada)", () => {
  it("ida y vuelta conserva plantilla, ajustes por plantilla y pasos", () => {
    const prefs = { ...defaultLabPrefs("glass"), overrides: { glass: { width: 420 }, terminal: { accent: "#ff0000" } }, tours: { lab: { title: "Mío" } }, autoStart: false };
    expect(coerceLabPrefs(JSON.parse(JSON.stringify(serializeLabPrefs(prefs))), [TOUR])).toEqual(prefs);
  });

  it("versión desconocida o datos corruptos vuelven a los valores por defecto, por bloques", () => {
    expect(coerceLabPrefs({ v: 99, template: "glass" }, [TOUR])).toEqual(defaultLabPrefs());
    const partial = coerceLabPrefs({ v: 1, template: "nope", overrides: { glass: { width: "x" } }, autoStart: "yes", contextual: false }, [TOUR]);
    expect(partial).toEqual({ ...defaultLabPrefs(), contextual: false });
  });
});
