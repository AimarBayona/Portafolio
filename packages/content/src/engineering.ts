import type { ArchitectureConcept, Capability, LabEntry, LeadershipPractice, Technology } from "./types";

/** Dominios de ingeniería. Sólo se incluyen dominios con al menos una evidencia documentada o demostrada. */
export const capabilities: Capability[] = [
  {
    id: "frontend",
    domain: "Ingeniería Frontend",
    summary: "Fortaleza principal: aplicaciones corporativas con React, Next.js y TypeScript.",
    items: [
      { label: "React · Next.js · TypeScript", evidence: "professional" },
      { label: "Arquitectura modular y Atomic Design", evidence: "professional" },
      { label: "Componentes reutilizables", evidence: "professional" },
      { label: "Angular (servicios, observables, rutas, formularios)", evidence: "professional" },
      { label: "Tailwind · SCSS · CSS · MUI", evidence: "skill" },
      { label: "Vue 3 · Svelte 5", evidence: "demo" },
    ],
  },
  {
    id: "architecture",
    domain: "Arquitectura Frontend",
    summary: "Estándares técnicos, SDKs y librerías internas para múltiples aplicaciones.",
    items: [
      { label: "Decisiones de arquitectura Frontend", evidence: "professional" },
      { label: "SDKs y librerías internas", evidence: "professional" },
      { label: "Microfrontends con Angular", evidence: "complementary" },
      { label: "Microfrontends multi-framework (este portafolio)", evidence: "demo" },
    ],
  },
  {
    id: "backend",
    domain: "Ingeniería Backend",
    summary: "Servicios y lógica de negocio que complementan el trabajo frontend.",
    items: [
      { label: "Java · Spring Boot", evidence: "professional" },
      { label: "Node.js · Express", evidence: "professional" },
      { label: "APIs REST", evidence: "professional" },
    ],
  },
  {
    id: "integration",
    domain: "Integración de sistemas",
    summary: "Sincronización entre múltiples cores y sistemas en entornos corporativos.",
    items: [
      { label: "Service Bus", evidence: "professional" },
      { label: "Integraciones REST entre servicios", evidence: "professional" },
      { label: "Consistencia y continuidad de procesos", evidence: "professional" },
    ],
  },
  {
    id: "data",
    domain: "Ingeniería de datos",
    summary: "Consultas, lógica y mantenimiento de datos empresariales.",
    items: [
      { label: "Oracle · SQL · PL/SQL", evidence: "professional" },
      { label: "MongoDB", evidence: "professional" },
      { label: "MySQL con Prisma · MongoDB con Mongoose", evidence: "professional" },
      { label: "PostgreSQL", evidence: "skill" },
    ],
  },
  {
    id: "enterprise",
    domain: "Desarrollo empresarial",
    summary: "Plataformas corporativas con contenido administrable y formularios gestionados.",
    items: [
      { label: "Form.io", evidence: "professional" },
      { label: "Prismic", evidence: "professional" },
      { label: "Módulos de usuarios, permisos y trazabilidad", evidence: "professional" },
    ],
  },
  {
    id: "delivery",
    domain: "Entrega y calidad",
    summary: "Releases coordinados con equipos Backend, QA y DevOps.",
    items: [
      { label: "Coordinación de releases", evidence: "professional" },
      { label: "Git · Azure DevOps", evidence: "professional" },
      { label: "Jest · JUnit · Postman · Swagger", evidence: "skill" },
      { label: "Scrum · XP · Kanban", evidence: "skill" },
    ],
  },
  {
    id: "performance",
    domain: "Ingeniería de rendimiento",
    summary: "Optimización de rendimiento en estructuras frontend escalables.",
    items: [
      { label: "Optimización de rendimiento frontend", evidence: "professional" },
      { label: "Virtualización, render diferido y lazy loading", evidence: "demo" },
    ],
  },
];

export const technologies: Technology[] = [
  ...(["TypeScript", "JavaScript", "Java", "SQL", "PL/SQL"] as const).map((name) => ({ name, category: "Lenguajes" as const, evidence: "professional" as const, sources: ["cv" as const] })),
  ...(["React", "Next.js", "Angular", "Spring Boot", "Node.js", "Express", "MUI"] as const).map((name) => ({ name, category: "Frameworks y librerías" as const, evidence: "professional" as const, sources: ["cv" as const] })),
  { name: "Tailwind CSS", category: "Frameworks y librerías", evidence: "skill", sources: ["cv"] },
  { name: "SCSS", category: "Frameworks y librerías", evidence: "skill", sources: ["cv"] },
  { name: "Vue 3", category: "Frameworks y librerías", evidence: "demo", sources: ["portfolio"] },
  { name: "Svelte 5", category: "Frameworks y librerías", evidence: "demo", sources: ["portfolio"] },
  { name: "Form.io", category: "Plataformas de contenido y formularios", evidence: "professional", sources: ["cv"] },
  { name: "Prismic", category: "Plataformas de contenido y formularios", evidence: "professional", sources: ["cv"] },
  { name: "Arquitectura modular", category: "Arquitectura", evidence: "professional", sources: ["cv"] },
  { name: "Atomic Design", category: "Arquitectura", evidence: "professional", sources: ["cv"] },
  { name: "SDKs y librerías internas", category: "Arquitectura", evidence: "professional", sources: ["cv"] },
  { name: "Microfrontends", category: "Arquitectura", evidence: "complementary", sources: ["cv"] },
  { name: "Oracle", category: "Bases de datos", evidence: "professional", sources: ["cv"] },
  { name: "MongoDB", category: "Bases de datos", evidence: "professional", sources: ["cv"] },
  { name: "MySQL", category: "Bases de datos", evidence: "professional", sources: ["cv"] },
  { name: "PostgreSQL", category: "Bases de datos", evidence: "skill", sources: ["cv"] },
  { name: "Prisma", category: "Bases de datos", evidence: "professional", sources: ["cv"] },
  { name: "Mongoose", category: "Bases de datos", evidence: "professional", sources: ["cv"] },
  { name: "APIs REST", category: "Integración", evidence: "professional", sources: ["cv"] },
  { name: "Service Bus", category: "Integración", evidence: "professional", sources: ["cv"] },
  { name: "Git", category: "Herramientas y entrega", evidence: "professional", sources: ["cv"] },
  { name: "Azure DevOps", category: "Herramientas y entrega", evidence: "professional", sources: ["cv"] },
  { name: "Jest", category: "Testing y APIs", evidence: "skill", sources: ["cv"] },
  { name: "JUnit", category: "Testing y APIs", evidence: "skill", sources: ["cv"] },
  { name: "Postman", category: "Testing y APIs", evidence: "skill", sources: ["cv"] },
  { name: "Swagger", category: "Testing y APIs", evidence: "skill", sources: ["cv"] },
  { name: "Vitest", category: "Testing y APIs", evidence: "demo", sources: ["portfolio"] },
  { name: "Scrum", category: "Metodologías", evidence: "skill", sources: ["cv"] },
  { name: "XP", category: "Metodologías", evidence: "skill", sources: ["cv"] },
  { name: "Kanban", category: "Metodologías", evidence: "skill", sources: ["cv"] },
];

/**
 * Clasificación de estilos arquitectónicos. `not-documented` se usa sólo internamente
 * (documentación de pendientes); el sitio no lo atribuye como experiencia.
 */
export const architectureConcepts: ArchitectureConcept[] = [
  { name: "Arquitectura modular", status: "professional", note: "Aplicaciones frontend con arquitectura modular y Atomic Design (SURA México)." },
  { name: "Microfrontends", status: "complementary", note: "Proyectos Angular orientados a microfrontends; además, este portafolio los implementa con cuatro frameworks." },
  { name: "Integración entre sistemas", status: "professional", note: "Sincronización entre múltiples cores mediante APIs REST y Service Bus." },
  { name: "Sistemas distribuidos", status: "complementary", note: "Integración de módulos frontend dentro de arquitecturas distribuidas." },
  { name: "Librerías compartidas / SDKs", status: "professional", note: "Estandarización de componentes y procesos entre múltiples aplicaciones." },
  { name: "Contratos de mensajería tipados", status: "demo", note: "Protocolo postMessage versionado y validado (@portfolio/contracts)." },
  { name: "Event-Driven Architecture", status: "not-documented", note: "El CV documenta Service Bus como mecanismo de integración, no EDA como estilo arquitectónico." },
  { name: "Microservices", status: "not-documented", note: "Sin evidencia en las fuentes." },
  { name: "Modular Monolith", status: "not-documented", note: "Sin evidencia en las fuentes." },
  { name: "Clean / Hexagonal Architecture", status: "not-documented", note: "Sin evidencia en las fuentes." },
  { name: "Domain-Driven Design", status: "not-documented", note: "Sin evidencia en las fuentes." },
  { name: "CQRS", status: "not-documented", note: "Sin evidencia en las fuentes." },
  { name: "API Gateway", status: "not-documented", note: "Sin evidencia en las fuentes." },
];

export const leadership: LeadershipPractice[] = [
  {
    practice: "Definir estándares de desarrollo",
    example: "Definición de estándares técnicos y decisiones de arquitectura Frontend para soluciones corporativas del sector asegurador.",
    evidence: "professional",
    sources: ["cv"],
  },
  {
    practice: "Tomar decisiones arquitectónicas",
    example: "Rol de Frontend Technical Lead en proyectos para SURA México: arquitectura modular, Atomic Design y librerías compartidas.",
    evidence: "professional",
    sources: ["cv", "carta"],
  },
  {
    practice: "Mejorar calidad y productividad",
    example: "SDKs y librerías internas que mantienen la consistencia técnica y visual y contribuyen a la productividad de los equipos.",
    evidence: "professional",
    sources: ["cv"],
  },
  {
    practice: "Coordinar entregas",
    example: "Coordinación de releases y trabajo conjunto con equipos Backend, QA y DevOps.",
    evidence: "professional",
    sources: ["cv", "carta"],
  },
  {
    practice: "Evaluar tecnologías",
    example: "Este portafolio documenta en ADRs las alternativas descartadas y sus trade-offs (iframes vs Module Federation, Pinia, Bootstrap aislado).",
    evidence: "demo",
    sources: ["portfolio"],
  },
];

export const labEntries: LabEntry[] = [
  {
    frameId: "react",
    title: "Component Engineering",
    focus: "Composición, hooks y resiliencia de interfaces.",
    demonstrates: ["Compound Components + Context", "Controlado vs no controlado", "Context vs store externo (useSyncExternalStore)", "Profiler + virtualización medidos", "Suspense + lazy por sección", "Error Boundaries y reintentos", "Formularios con esquema tipado", "TypeScript genérico"],
    careerRelation: { evidence: "professional", note: "React es la fortaleza principal documentada (SURA México y proyectos sectoriales)." },
  },
  {
    frameId: "angular",
    title: "Enterprise Architecture",
    focus: "Modularización por dominio, DI y flujos reactivos.",
    demonstrates: ["Standalone Components + model()", "Signals y effects", "Ámbitos de inyección (root, componente, ruta)", "RxJS: switch/merge/concat/exhaustMap", "Reactive Forms tipados y validadores async", "Guards, resolvers, interceptors y lazy routes", "Dashboard con ErrorHandler", "108 pruebas con vitest"],
    careerRelation: { evidence: "complementary", note: "Angular con Node.js en Fundación Progresar y en proyectos orientados a microfrontends: experiencia complementaria a la especialidad React." },
  },
  {
    frameId: "vue",
    title: "Reactive Engineering",
    focus: "Formularios dirigidos por esquema con Composition API.",
    demonstrates: ["Composition API + script setup", "Composables", "computed / watch", "defineModel", "Slots", "Componentes asíncronos", "ref vs shallowRef medido"],
    careerRelation: { evidence: "not-documented", note: "Demostración técnica. Vue no figura en la experiencia profesional documentada." },
  },
  {
    frameId: "svelte",
    title: "Lightweight Engineering",
    focus: "Reactividad compilada y rendimiento con poco JavaScript.",
    demonstrates: ["Runes ($state, $derived, $effect)", "Snippets", "Virtualización", "Transitions + animate:flip", "svelte:boundary", "Clases reactivas y $state.raw"],
    careerRelation: { evidence: "not-documented", note: "Demostración técnica. Svelte no figura en la experiencia profesional documentada." },
  },
];
