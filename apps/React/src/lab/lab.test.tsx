import { isFrameToHostMessage, createMessage } from "@portfolio/contracts";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import App from "../App";
import { HostProvider } from "../host/HostProvider";
import { AREAS, GROUPS, pathOf, resolve, SECTIONS, SEQUENCE, trailOf } from "./manifest";
import { parseHash } from "./router";
import { INDEX, search } from "./search";

describe("manifiesto", () => {
  it("ids únicos, demos con componente y secciones dentro del límite del protocolo (12)", () => {
    const ids = AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const area of AREAS) {
      expect(area.demos.length).toBeGreaterThan(0);
      expect(new Set(area.demos.map((d) => d.id)).size).toBe(area.demos.length);
      for (const r of area.related) expect(ids).toContain(r);
    }
    expect(SECTIONS.length).toBeLessThanOrEqual(12);
    expect(GROUPS.flatMap((g) => g.areas)).toHaveLength(AREAS.length);
  });

  it("resuelve inicio, áreas, demos y rutas inexistentes", () => {
    expect(resolve("")).toEqual({ kind: "home" });
    expect(resolve("overview")).toEqual({ kind: "home" });
    expect(resolve("components").kind).toBe("area");
    expect(resolve("components/popover")).toMatchObject({ kind: "demo", demo: { id: "popover" } });
    expect(resolve("nada").kind).toBe("not-found");
    expect(resolve("components/nada").kind).toBe("not-found");
    expect(resolve("components/tabs/extra").kind).toBe("not-found");
  });

  it("un área con una sola demo la muestra directamente, con la ruta del área como canónica", () => {
    const r = resolve("state/context-vs-store");
    expect(r.kind).toBe("demo");
    expect(pathOf(r)).toBe("state");
    expect(pathOf(resolve("state"))).toBe("state");
    expect(trailOf(r)).toEqual([{ path: "state", label: "Estado" }]);
  });

  it("las migas que se envían al host cumplen el contrato", () => {
    for (const { area, demo } of SEQUENCE) {
      const r = resolve(`${area.id}/${demo.id}`);
      const message = createMessage({ type: "ROUTE", frameId: "react", section: area.id, path: pathOf(r), trail: trailOf(r) });
      expect(isFrameToHostMessage(message)).toBe(true);
    }
  });
});

describe("router por hash", () => {
  it("normaliza el formato nuevo y el antiguo y marca el inválido", () => {
    expect(parseHash("")).toBe("");
    expect(parseHash("#/")).toBe("");
    expect(parseHash("#/performance/bench/")).toBe("performance/bench");
    expect(parseHash("#performance")).toBe("performance");
    expect(parseHash("#/<script>")).toMatch(/^!/);
    expect(parseHash("#/a/b/c/d/e")).toMatch(/^!/);
  });
});

describe("búsqueda interna", () => {
  it("encuentra por título, concepto y sin acentos, con el título primero", () => {
    expect(search("validacion")[0]?.path).toBe("forms");
    expect(search("portal")[0]?.path).toBe("components/popover");
    expect(search("useSyncExternalStore").map((h) => h.path)).toContain("state");
    // El área cuyo nombre coincide va primero; la demo que usa el concepto, a continuación.
    expect(search("memo rendimiento").map((h) => h.path).slice(0, 2)).toEqual(["performance", "performance/bench"]);
    expect(search("zzz")).toEqual([]);
    expect(search("   ")).toEqual([]);
  });

  it("indexa todas las demos", () => {
    expect(INDEX.filter((e) => e.kind === "Demo")).toHaveLength(SEQUENCE.length);
  });
});

describe("shell del laboratorio (modo independiente)", () => {
  beforeAll(() => {
    // jsdom no implementa <dialog> modal por completo.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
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

  const go = async (hash: string) => {
    await act(async () => {
      window.location.hash = hash;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
  };

  it("inicio: mapa con todas las áreas y migas en la raíz", async () => {
    renderLab();
    expect(await screen.findByRole("heading", { level: 1, name: "Component Engineering Studio" })).toBeTruthy();
    const map = screen.getAllByRole("navigation", { name: "Mapa del laboratorio" })[0]!;
    for (const area of AREAS) expect(within(map).getByRole("link", { name: new RegExp(area.label) })).toBeTruthy();
    const crumbs = screen.getAllByRole("navigation", { name: "Ubicación en el laboratorio" })[0]!;
    expect(within(crumbs).getByText("React Lab").getAttribute("aria-current")).toBe("page");
  });

  it("área → demo: migas, ubicación actual en el mapa y título del documento", async () => {
    renderLab();
    await go("#/components");
    expect(await screen.findByRole("heading", { level: 1, name: "APIs de componentes" })).toBeTruthy();
    await go("#/components/popover");
    // Demo en un chunk diferido: margen mayor que el de findBy por defecto (1 s).
    expect(await screen.findByRole("heading", { level: 1, name: /Popover: portal/ }, { timeout: 5000 })).toBeTruthy();
    const crumbs = screen.getAllByRole("navigation", { name: "Ubicación en el laboratorio" })[0]!;
    expect(within(crumbs).getByRole("link", { name: "Componentes" }).getAttribute("href")).toBe("#/components");
    expect(within(crumbs).getByText(/Popover: portal/).getAttribute("aria-current")).toBe("page");
    const map = screen.getAllByRole("navigation", { name: "Mapa del laboratorio" })[0]!;
    expect(within(map).getByRole("link", { name: /Popover: portal/ }).getAttribute("aria-current")).toBe("page");
    expect(document.title).toMatch(/^Popover: portal.* · React Lab$/);
    expect(screen.getByRole("navigation", { name: "Demo anterior y siguiente" })).toBeTruthy();
  });

  it("ruta inexistente: vista propia con sugerencias y vuelta al mapa", async () => {
    renderLab();
    await go("#/rendimiento-x/memo");
    expect(await screen.findByRole("heading", { level: 1, name: /no existe/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Banco de pruebas/ })).toBeTruthy();
  });

  it("la búsqueda navega con el teclado", async () => {
    const user = userEvent.setup();
    renderLab();
    await screen.findByRole("heading", { level: 1 });
    await user.keyboard("{Control>}k{/Control}");
    const box = screen.getByRole("combobox", { name: /Buscar demos/ });
    await user.type(box, "diferida");
    await user.keyboard("{Enter}");
    expect(window.location.hash).toBe("#/performance/deferred");
    expect(await screen.findByRole("heading", { level: 1, name: "Input urgente, lista diferida" }, { timeout: 5000 })).toBeTruthy();
  });
});
