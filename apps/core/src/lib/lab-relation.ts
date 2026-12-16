import type { LabEntry } from "@portfolio/content";
import { FRAME_META } from "@portfolio/contracts";

/**
 * Relación de un laboratorio con la trayectoria. El laboratorio es siempre una demostración
 * técnica de este portafolio, nunca un trabajo comercial; lo que cambia es la experiencia
 * documentada con la tecnología (CV y carta).
 */
export function labRelation(lab: LabEntry): { badge: string; tech: string; short: string } {
  const name = FRAME_META[lab.frameId].label;
  switch (lab.careerRelation.evidence) {
    case "professional":
      return { badge: "Demostración técnica", tech: `${name}: experiencia profesional`, short: "Demo · experiencia profesional" };
    case "complementary":
      return { badge: "Demostración técnica", tech: `${name}: experiencia complementaria`, short: "Demo · experiencia complementaria" };
    default:
      return { badge: "Demostración técnica", tech: `${name}: sin experiencia profesional documentada`, short: "Sólo demostración" };
  }
}
