import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import Sparkline from "./Sparkline.svelte";
import { makeBuilds } from "./VirtualList.svelte";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("makeBuilds (datos sintéticos)", () => {
  it("es determinista y genera códigos únicos", () => {
    const a = makeBuilds(500);
    expect(a).toEqual(makeBuilds(500));
    expect(new Set(a.map((b) => b.code)).size).toBe(500);
    expect(a[0]?.code).toBe("BLD-00001");
  });

  it("mantiene duraciones dentro del rango declarado", () => {
    for (const b of makeBuilds(2000)) {
      expect(b.seconds).toBeGreaterThanOrEqual(20);
      expect(b.seconds).toBeLessThan(560);
    }
  });
});

describe("Sparkline (componente compilado)", () => {
  it("deriva mínimo, máximo y último con $derived", () => {
    const target = document.createElement("div");
    document.body.append(target);
    const component = mount(Sparkline, { target, props: { values: [4, 9, 2, 7], label: "Duración" } });
    flushSync();
    const svg = target.querySelector("svg");
    expect(svg?.getAttribute("aria-label")).toBe("Duración: mínimo 2, máximo 9, último 7");
    expect(target.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(4);
    unmount(component);
  });

  it("propaga el fallo de inicialización para que lo capture <svelte:boundary>", () => {
    const target = document.createElement("div");
    expect(() => mount(Sparkline, { target, props: { values: [1, 2], label: "x", explode: true } })).toThrow("Fallo simulado");
  });
});
