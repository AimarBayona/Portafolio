import { describe, expect, it } from "vitest";
import { createOnboardingEngine, serializeProgress, TOURS, tourErrors, type OnboardingProgress, type Tour } from "./index";

function memory(initial: unknown = null) {
  let saved: unknown = initial;
  return { load: () => saved, save: (p: OnboardingProgress) => void (saved = serializeProgress(p)), read: () => saved };
}

const TOUR: Tour = {
  id: "t",
  audience: "developer",
  title: "T",
  description: "d",
  minutes: 2,
  steps: [
    { id: "a", route: "/", title: "A", body: "a" },
    { id: "b", route: "/lab", title: "B", body: "b", minWidth: 768 },
    { id: "c", route: "/cv", title: "C", body: "c" },
  ],
};

describe("contenido", () => {
  it("todos los recorridos cumplen el esquema", () => {
    for (const tour of TOURS) expect(tourErrors(tour)).toEqual([]);
  });

  it("el esquema rechaza rutas y selectores peligrosos", () => {
    const bad: Tour = { ...TOUR, steps: [{ id: "x", route: "javascript:alert(1)", target: "<img onerror>", title: "x", body: "x" }] };
    expect(tourErrors(bad)).toHaveLength(2);
  });
});

describe("motor", () => {
  it("recorre, completa y persiste", () => {
    const store = memory();
    const engine = createOnboardingEngine([TOUR], store, () => ({ viewportWidth: 1280 }));
    expect(engine.start("t")).toBe(true);
    expect(engine.currentStep()?.total).toBe(3);
    engine.next();
    engine.next();
    expect(engine.currentStep()?.step.id).toBe("c");
    engine.prev();
    expect(engine.currentStep()?.step.id).toBe("b");
    engine.next();
    engine.next();
    expect(engine.getState().active).toBeNull();
    expect(store.read()).toEqual({ v: 2, completed: ["t"], dismissed: true, paused: {} });
  });

  it("omite pasos que no aplican al viewport", () => {
    const engine = createOnboardingEngine([TOUR], memory(), () => ({ viewportWidth: 375 }));
    engine.start("t");
    engine.next();
    expect(engine.currentStep()?.step.id).toBe("c");
    expect(engine.currentStep()?.total).toBe(2);
  });

  it("saltar no marca como completado; progreso corrupto vuelve al inicio", () => {
    const engine = createOnboardingEngine([TOUR], memory({ v: 9, completed: "x" }), () => ({ viewportWidth: 1280 }));
    expect(engine.getState()).toEqual({ active: null, completed: [], dismissed: false, paused: {} });
    engine.start("t");
    engine.skip();
    expect(engine.getState().completed).toEqual([]);
    expect(engine.start("nope")).toBe(false);
  });

  it("notifica a los suscriptores", () => {
    const engine = createOnboardingEngine([TOUR], memory(), () => ({ viewportWidth: 1280 }));
    let calls = 0;
    const off = engine.subscribe(() => calls++);
    engine.dismiss();
    off();
    engine.reset();
    expect(calls).toBe(1);
  });
});
