export * from "./types";
export * from "./profile";
export * from "./projects";
export * from "./domains";
export * from "./engineering";
export * from "./adr";
export * from "./fullstack";

import type { EvidenceLevel } from "./types";

/** Campos sin respaldo documental. El sitio no los inventa; se completan cuando el propietario los aporte. */
export const PENDING_FIELDS: { field: string; reason: string }[] = [
  { field: "profile.contact.linkedin", reason: "URL de LinkedIn no incluida en CV ni carta." },
  { field: "profile.contact.github", reason: "URL de GitHub no incluida en CV ni carta." },
  { field: "experiences[*].outcomes", reason: "El CV no documenta métricas cuantitativas de resultados." },
  { field: "experiences.angular-microfrontends.period", reason: "Periodo y empresas no especificados en el CV." },
  { field: "certifications", reason: "No se documentan certificaciones." },
  { field: "site.url", reason: "Dominio de producción pendiente (NEXT_PUBLIC_SITE_URL)." },
];

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  professional: "Experiencia profesional",
  complementary: "Experiencia complementaria",
  skill: "Competencia declarada",
  demo: "Demostración en este portafolio",
};

export const EVIDENCE_SHORT: Record<EvidenceLevel, string> = {
  professional: "Profesional",
  complementary: "Complementaria",
  skill: "Competencia",
  demo: "Demo",
};
export * from "./lifecycle";
export * from "./cockpit-case";
