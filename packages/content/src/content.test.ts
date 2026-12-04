import { describe, expect, it } from "vitest";
import { capabilities, experiences, leadership, PENDING_FIELDS, profile, projects, technologies } from "./index";

describe("integridad del modelo de contenido", () => {
  it("toda afirmación profesional o complementaria cita el CV o la carta", () => {
    const sourced = [...experiences, ...projects, ...technologies, ...leadership];
    for (const item of sourced) {
      if (item.evidence === "professional" || item.evidence === "complementary") {
        expect(item.sources.some((s) => s === "cv" || s === "carta"), JSON.stringify(item).slice(0, 80)).toBe(true);
      }
      if (item.evidence === "demo") expect(item.sources).toContain("portfolio");
    }
  });

  it("los proyectos demostrativos nunca se presentan como profesionales", () => {
    for (const p of projects) {
      expect(p.kind === "portfolio").toBe(p.evidence === "demo");
      if (p.kind === "professional") expect(experiences.some((e) => e.id === p.experienceId)).toBe(true);
    }
  });

  it("los enlaces sin URL están registrados como pendientes", () => {
    for (const link of profile.contact.filter((c) => c.public && c.href === null)) {
      expect(PENDING_FIELDS.some((p) => p.field === `profile.contact.${link.kind}`)).toBe(true);
    }
  });

  it("no hay resultados cuantitativos sin fuente (ningún número inventado en outcomes)", () => {
    for (const e of experiences) expect(e.outcomes).toEqual([]);
    for (const p of projects) for (const o of p.outcomes) expect(o).not.toMatch(/\d+\s*%/);
  });

  it("identificadores únicos", () => {
    const ids = [...experiences.map((e) => e.id), ...projects.map((p) => p.id), ...capabilities.map((c) => c.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });
});
