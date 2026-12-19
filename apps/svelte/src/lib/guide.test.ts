import { describe, expect, it } from "vitest";
import { tourErrors } from "@portfolio/onboarding";
import { SECTIONS } from "./host.svelte";
import { SVELTE_INTRO_TOUR, SVELTE_TOURS } from "./guide.svelte";

describe("recorridos del laboratorio Svelte", () => {
  it("cumplen el esquema y viven en secciones reales", () => {
    const ids: string[] = SECTIONS.map((s) => s.id);
    for (const t of SVELTE_TOURS) {
      expect(tourErrors(t, { route: /^[a-z-]+$/ })).toEqual([]);
      for (const s of t.steps) expect(ids).toContain(s.route);
    }
    expect(SVELTE_TOURS.map((t) => t.id)).toContain(SVELTE_INTRO_TOUR);
  });
});
