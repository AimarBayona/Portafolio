import { EVIDENCE_SHORT, experiences, labEntries, profile, projects } from "@portfolio/content";
import { FRAME_META } from "@portfolio/contracts";

/**
 * Vista de la portada derivada de `@portfolio/content`: la comparten las composiciones
 * Bento, Minimal, Corporate e Immersive. No añade datos: sólo selecciona y ordena.
 */
export const home = {
  profile,
  current: experiences.find((e) => e.period.end === null && e.period.start) ?? experiences[0]!,
  timeline: experiences.filter((e) => e.period.start),
  complementary: experiences.filter((e) => !e.period.start),
  featured: projects.find((p) => p.id === "integracion-cores") ?? projects[0]!,
  professionalProjects: projects.filter((p) => p.kind === "professional"),
  demoProjects: projects.filter((p) => p.kind === "portfolio"),
  /** React primero, Angular segundo: la jerarquía de especialización del portafolio. */
  labs: labEntries.map((l) => ({ ...l, meta: FRAME_META[l.frameId], relation: l.careerRelation.evidence === "not-documented" ? "Sólo demostración" : EVIDENCE_SHORT[l.careerRelation.evidence] })),
  email: profile.contact.find((c) => c.kind === "email" && c.public && c.href) ?? null,
  phone: profile.contact.find((c) => c.kind === "phone" && c.public && c.href) ?? null,
  education: profile.education[0] ?? null,
};

export const lab = (id: "react" | "angular" | "vue" | "svelte") => home.labs.find((l) => l.frameId === id)!;
