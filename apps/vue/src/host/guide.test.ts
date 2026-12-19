import { describe, expect, it } from "vitest";
import { tourErrors } from "@portfolio/onboarding";
import { SECTIONS } from "./host";
import { VUE_INTRO_TOUR, VUE_TOURS } from "./guide";

describe("recorridos del laboratorio Vue", () => {
  it("cumplen el esquema y viven en secciones reales", () => {
    const ids: string[] = SECTIONS.map((s) => s.id);
    for (const t of VUE_TOURS) {
      expect(tourErrors(t, { route: /^[a-z-]+$/ })).toEqual([]);
      for (const s of t.steps) expect(ids).toContain(s.route);
    }
    expect(VUE_TOURS.map((t) => t.id)).toContain(VUE_INTRO_TOUR);
  });
});
