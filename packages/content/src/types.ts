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

/**
 * Fragmento de código mostrado en el sitio. El origen se declara siempre:
 * - `portfolio`: extraído literalmente de este repositorio; `content.test.ts` comprueba que
 *   sigue existiendo en `file` (no puede quedar desactualizado en silencio).
 * - `illustrative`: escrito para explicar un patrón o una técnica. NO es código de clientes
 *   ni de proyectos profesionales, y la interfaz lo rotula así.
 */
export type CodeSnippet = {
  id: string;
  title: string;
  language: "ts" | "tsx" | "sql" | "plsql" | "java" | "prisma" | "js";
  origin: "portfolio" | "illustrative";
  /** Ruta relativa a la raíz del monorepo. Obligatoria si `origin === "portfolio"`. */
  file?: string;
  code: string;
  note?: string;
};

/** Reto documentado y la respuesta aplicada. Sólo se registran retos presentes en las fuentes. */
export type ProjectChallenge = { challenge: string; solution: string };

/** Composición editorial de la página de detalle: cada proyecto se cuenta con su propio formato. */
export type ProjectLayout = "library" | "flow" | "platforms" | "modules" | "fullstack" | "ecosystem";

export type Project = {
  id: string;
  name: string;
  /** Una línea: qué es el proyecto, sin adjetivos. */
  tagline: string;
  layout: ProjectLayout;
  kind: "professional" | "portfolio";
  experienceId: string | null;
  context: string;
  problem: string;
  /** Necesidad de negocio documentada. `null` = no consta en las fuentes. */
  businessNeed: string | null;
  /** Objetivo de la solución documentado. `null` = no consta en las fuentes. */
  objective: string | null;
  solution: string;
  architecture: string;
  stack: string[];
  responsibilities: string[];
  patterns: string[];
  decisions: string[];
  challenges: ProjectChallenge[];
  outcomes: string[];
  learnings: string[];
  evidenceNotes: string[];
  snippets: CodeSnippet[];
  diagram?: "integration" | "sdk" | "ecosystem";
  /** Flujo de información conceptual, paso a paso, compuesto sólo con piezas documentadas. */
  flow?: string[];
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

/* ------------------------------------------------------------------------- */
/* Dominios de ingeniería (páginas /engineering/*)                            */
/* ------------------------------------------------------------------------- */

/** Paso del recorrido de una petición: capa, responsabilidad y respaldo. */
export type FlowStep = {
  id: string;
  layer: string;
  title: string;
  responsibility: string;
  tech: string[];
  /** Qué entra y qué sale de la capa. */
  contract: string;
  evidence: EvidenceLevel;
};

export type RequestFlow = {
  id: string;
  label: string;
  context: string;
  steps: FlowStep[];
} & Sourced;

/** Práctica frontend: qué problema resuelve, cómo se usa y dónde está la evidencia. */
export type FrontendPractice = {
  id: string;
  name: string;
  problem: string;
  approach: string;
  professional: string | null;
  demos: { label: string; href: string }[];
  evidence: EvidenceLevel;
};

/** Tecnología de datos con su uso documentado. */
export type DataTechnology = {
  name: string;
  kind: "Relacional" | "Documental" | "Lenguaje" | "ORM / ODM";
  usage: string;
} & Sourced;

/** Entidad del modelo ilustrativo (diagrama entidad-relación). */
export type DataEntity = {
  name: string;
  columns: { name: string; type: string; key?: "PK" | "FK" | "UK" }[];
};

export type DataRelation = { from: string; to: string; label: string; cardinality: "1:N" | "N:1" | "1:1" };

/** Criterio de decisión técnica explicado (trade-off), sin atribuirlo a un proyecto concreto. */
export type TradeOff = { question: string; favors: string[]; against: string[]; criterion: string };
