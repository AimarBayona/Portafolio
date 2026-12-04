/**
 * Nivel de evidencia de cada afirmación del portafolio.
 *
 * - `professional`: descrita en una experiencia laboral del CV o de la carta (rol, empresa, periodo).
 * - `complementary`: declarada en el CV como experiencia complementaria, sin empresa/periodo concretos.
 * - `skill`: listada en "Competencias técnicas", sin detalle de uso en un rol.
 * - `demo`: demostrada sólo en este portafolio (código abierto y ejecutable), no en proyectos comerciales.
 */
export type EvidenceLevel = "professional" | "complementary" | "skill" | "demo";

/** Documento de origen de una afirmación. `portfolio` = el propio código de este repositorio. */
export type SourceDoc = "cv" | "carta" | "portfolio";

export type Sourced = { evidence: EvidenceLevel; sources: SourceDoc[] };

export type ContactLink = {
  kind: "email" | "linkedin" | "github" | "website" | "phone";
  label: string;
  href: string | null;
  /** Visible públicamente en el sitio. */
  public: boolean;
};

export type Profile = {
  name: string;
  headline: string;
  roles: string[];
  location: string;
  summary: string[];
  positioning: string;
  strengths: { primary: string[]; complementary: string[] };
  interests: string[];
  languages: { name: string; level: string }[];
  education: { degree: string; institution: string; status: string }[];
  contact: ContactLink[];
  /** Año de inicio de la trayectoria documentada (no se infieren "años de experiencia"). */
  careerStartYear: number;
};

export type Experience = {
  id: string;
  company: string;
  context: string;
  role: string;
  period: { start: string; end: string | null; label: string };
  sectors: string[];
  responsibilities: string[];
  stack: string[];
  leadership: string[];
  /** Resultados documentados. Vacío = no hay resultados cuantificados en las fuentes. */
  outcomes: string[];
} & Sourced;

export type Project = {
  id: string;
  name: string;
  kind: "professional" | "portfolio";
  experienceId: string | null;
  context: string;
  problem: string;
  solution: string;
  architecture: string;
  stack: string[];
  responsibilities: string[];
  patterns: string[];
  decisions: string[];
  outcomes: string[];
  evidenceNotes: string[];
  diagram?: "integration" | "sdk" | "ecosystem";
} & Sourced;

export type Capability = {
  id: string;
  domain: string;
  summary: string;
  items: { label: string; evidence: EvidenceLevel }[];
};

export type TechCategory =
  | "Lenguajes"
  | "Frameworks y librerías"
  | "Plataformas de contenido y formularios"
  | "Arquitectura"
  | "Bases de datos"
  | "Integración"
  | "Herramientas y entrega"
  | "Testing y APIs"
  | "Metodologías";

export type Technology = { name: string; category: TechCategory } & Sourced;

export type ArchitectureConcept = {
  name: string;
  status: EvidenceLevel | "not-documented";
  note: string;
};

export type LeadershipPractice = {
  practice: string;
  example: string;
} & Sourced;

export type Adr = {
  id: string;
  title: string;
  status: "Aceptada" | "Propuesta" | "Reemplazada";
  context: string;
  constraints: string[];
  decision: string;
  implementation: string;
  advantages: string[];
  limitations: string[];
  alternatives: { option: string; reason: string }[];
};

export type LabEntry = {
  frameId: "react" | "angular" | "vue" | "svelte";
  title: string;
  focus: string;
  demonstrates: string[];
  /** Relación de la tecnología con la trayectoria documentada. */
  careerRelation: { evidence: EvidenceLevel | "not-documented"; note: string };
};
