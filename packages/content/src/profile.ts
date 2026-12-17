import type { Experience, Profile } from "./types";

/**
 * Fuentes: "CV_Aimar_Bayona.pdf" (cv, revisión de diciembre de 2026) y
 * "Carta_presentacion_y_perfil_profesional_Aimar_Bayona.pdf" (carta).
 * Toda afirmación profesional de este archivo procede de esos documentos.
 * Los campos sin respaldo quedan en `null` y se listan en `PENDING_FIELDS`.
 */
export const profile: Profile = {
  name: "Aimar Bayona Barrientos",
  headline: "Full Stack Developer · Frontend Architecture",
  roles: ["Ingeniero de Sistemas", "Full Stack Developer", "Frontend Technical Lead"],
  location: "Cúcuta, Colombia",
  positioning:
    "Ingeniero de Sistemas especializado en arquitectura y desarrollo Frontend con React, Next.js y TypeScript. Experiencia en soluciones empresariales, SDKs y librerías internas, integración de servicios y participación en Backend y gestión de datos.",
  summary: [
    "Soy Ingeniero de Sistemas y Full Stack Developer, con experiencia en aplicaciones web corporativas y una especialización sólida en arquitectura y desarrollo Frontend.",
    "Mi principal fortaleza está en la arquitectura y el desarrollo Frontend con React, Next.js y TypeScript, especialmente con Form.io, Prismic y SDKs y librerías internas orientadas a la reutilización y la estandarización.",
    "Complemento esa especialización con servicios Backend, integración de sistemas y gestión de datos empresariales: lógica sobre Oracle y MongoDB, integración de APIs REST y sincronización entre múltiples cores y sistemas mediante Service Bus, con Java Spring Boot y Node.js.",
    "También he participado en proyectos con Angular orientados a arquitecturas de microfrontends.",
  ],
  strengths: {
    primary: ["React", "Next.js", "TypeScript"],
    complementary: ["Java", "Spring Boot", "Node.js", "Oracle / PL-SQL"],
  },
  interests: ["Frontend", "Full Stack", "Backend", "Oracle y PL/SQL", "Arquitectura"],
  languages: [
    { name: "Español", level: "Nativo" },
    { name: "Inglés", level: "Conversacional técnico" },
  ],
  education: [{ degree: "Ingeniería de Sistemas", institution: "Universidad de Pamplona", status: "Graduado" }],
  contact: [
    { kind: "email", label: "aimarbayonab@gmail.com", href: "mailto:aimarbayonab@gmail.com", public: true },
    // Publicado por decisión del propietario (figura en el CV actualizado).
    { kind: "phone", label: "+57 312 356 8798", href: "tel:+573123568798", public: true },
    { kind: "linkedin", label: "LinkedIn", href: null, public: true },
    // Repositorio público de este portafolio (remoto del propio proyecto), no un perfil del CV.
    { kind: "github", label: "GitHub · código de este portafolio", href: "https://github.com/AimarBayona/Portafolio", public: true },
  ],
  careerStartYear: 2023,
};

export const experiences: Experience[] = [
  {
    id: "nelumbo-sura",
    company: "Nelumbo Consultores",
    context: "Proyectos del sector asegurador para SURA México",
    role: "Full Stack Developer / Frontend Technical Lead",
    period: { start: "2024-11", end: null, label: "Nov 2024 — Actualidad" },
    sectors: ["Seguros"],
    responsibilities: [
      "Desarrollo y evolución de soluciones digitales corporativas, con el frontend como principal área de especialización y participación activa en backend, integración y datos.",
      "Diseño y desarrollo de aplicaciones frontend con React, Next.js y TypeScript, aplicando arquitectura modular, componentes reutilizables y principios de Atomic Design.",
      "Desarrollo y mantenimiento de soluciones basadas en Form.io y Prismic, integradas con componentes, servicios y flujos de negocio corporativos.",
      "Diseño, implementación y mantenimiento de SDKs y librerías internas para estandarizar componentes, funcionalidades y procesos entre múltiples aplicaciones.",
      "Desarrollo y mantenimiento de servicios y lógica de negocio con Java Spring Boot e integración de APIs REST.",
      "Consultas, lógica y mantenimiento de información en Oracle mediante SQL y PL/SQL, además de trabajo con MongoDB.",
      "Mantenimiento de la sincronización e integración entre múltiples cores y sistemas mediante APIs REST, integraciones y Service Bus, asegurando consistencia en el intercambio de información y continuidad de procesos.",
    ],
    leadership: [
      "Definición de estándares técnicos y decisiones de arquitectura Frontend para soluciones corporativas.",
      "Coordinación de releases y trabajo conjunto con equipos Backend, QA y DevOps.",
    ],
    stack: ["React", "Next.js", "TypeScript", "Form.io", "Prismic", "MUI", "Java", "Spring Boot", "SQL", "Oracle", "PL/SQL", "MongoDB", "REST", "Service Bus", "Git", "Azure DevOps"],
    outcomes: [],
    evidence: "professional",
    sources: ["cv", "carta"],
  },
  {
    id: "nelumbo-proyectos",
    company: "Nelumbo Consultores",
    context: "Proyectos adicionales para los sectores de construcción, educación y salud",
    role: "Desarrollador Frontend",
    period: { start: "2024-02", end: "2024-10", label: "Feb 2024 — Oct 2024" },
    sectors: ["Construcción", "Educación", "Salud"],
    responsibilities: [
      "Desarrollo de plataformas web para los sectores de construcción, educación y salud.",
      "Implementación de módulos de usuarios, permisos, trazabilidad y gestión de información.",
      "Diseño de estructuras frontend escalables y optimización de rendimiento.",
      "Desarrollo con React, Next.js y TypeScript, priorizando reutilización y mantenibilidad.",
    ],
    leadership: [],
    stack: ["React", "Next.js", "TypeScript", "MUI", "Git"],
    outcomes: [],
    evidence: "professional",
    sources: ["cv", "carta"],
  },
  {
    id: "fundacion-progresar",
    company: "Fundación Progresar",
    context: "Capítulo Norte de Santander",
    role: "Desarrollador Web",
    period: { start: "2023-08", end: "2024-06", label: "Ago 2023 — Jun 2024" },
    sectors: ["Organización sin ánimo de lucro"],
    responsibilities: [
      "Desarrollo de aplicaciones web con Angular en frontend y Node.js/Express en backend.",
      "Implementación de APIs y lógica de negocio con TypeScript y JavaScript.",
      "Integración de bases de datos relacionales y no relacionales mediante Prisma y Mongoose.",
      "Formularios, rutas, comunicación entre componentes y manejo de asincronía mediante servicios y observables.",
      "Resolución de problemas de navegación, redirección de rutas y carga de datos asíncronos.",
    ],
    leadership: [],
    stack: ["Angular", "TypeScript", "Node.js", "Express", "Prisma", "Mongoose", "MySQL", "MongoDB"],
    outcomes: [],
    evidence: "professional",
    sources: ["cv", "carta"],
  },
  {
    id: "angular-microfrontends",
    company: "Proyectos independientes y corporativos",
    context: "Experiencia complementaria — Angular / Microfrontends",
    role: "Desarrollo Frontend",
    period: { start: "", end: null, label: "Periodo no especificado en el CV" },
    sectors: [],
    responsibilities: [
      "Participación en proyectos frontend basados en Angular orientados a arquitecturas de microfrontends.",
      "Construcción e integración de aplicaciones y módulos frontend dentro de arquitecturas distribuidas.",
    ],
    leadership: [],
    stack: ["Angular", "Microfrontends"],
    outcomes: [],
    evidence: "complementary",
    sources: ["cv", "carta"],
  },
];
