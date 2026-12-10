import type { MapEvidence } from "./fullstack";

/**
 * Ciclo de vida de una tarea de desarrollo: de la necesidad a producción.
 *
 * Es la pieza central de Ingeniería. No es un ejercicio para el visitante: resume cómo se
 * organiza el trabajo en el ecosistema técnico del CV. Integridad:
 *  - `cv` cita literalmente responsabilidades del CV (un test lo comprueba).
 *  - Una tecnología `professional` está en el stack de alguna experiencia o cita (`quote`)
 *    un fragmento literal del CV.
 *  - `reference` agrupa prácticas habituales que el CV no detalla: se muestran rotuladas,
 *    nunca como experiencia acreditada.
 */
export type LifecycleTech = { name: string; evidence: MapEvidence; quote?: string };

export type LifecycleStage = {
  id: string;
  title: string;
  /** Herramientas o capas, en una línea. */
  tools: string;
  summary: string;
  tech: LifecycleTech[];
  /** Responsabilidades del CV que corresponden a esta etapa (texto literal). */
  cv: string[];
  /** Prácticas de referencia que el CV no detalla. */
  reference: string[];
  /** Nodos del mapa Full Stack que intervienen en la etapa. */
  nodes: string[];
  /** Lo que la etapa entrega a la siguiente. */
  output: string;
};

export const LIFECYCLE: LifecycleStage[] = [
  {
    id: "planificacion",
    title: "Gestión y planificación",
    tools: "Azure DevOps",
    summary: "La necesidad se convierte en trabajo asignable, con alcance y criterios claros antes de escribir código.",
    tech: [{ name: "Azure DevOps", evidence: "professional" }],
    cv: ["Definición de estándares técnicos y decisiones de arquitectura Frontend para soluciones corporativas."],
    reference: ["Historias de usuario con criterios de aceptación", "Desglose en tareas técnicas, asignación y seguimiento en tablero"],
    nodes: ["azdo"],
    output: "Tarea definida, estimada y asignada.",
  },
  {
    id: "versionamiento",
    title: "Desarrollo y control de versiones",
    tools: "Git · Azure DevOps",
    summary: "Cada cambio vive en su rama y entra a la rama principal por pull request con revisión.",
    tech: [
      { name: "Git", evidence: "professional" },
      { name: "Azure DevOps", evidence: "professional" },
    ],
    cv: [],
    reference: ["Estrategia de ramas y convenciones de commits", "Pull requests con revisión de código antes del merge"],
    nodes: ["git", "azdo"],
    output: "Cambio revisado e integrado en la rama principal.",
  },
  {
    id: "construccion",
    title: "Construcción de la solución",
    tools: "Frontend · Backend · Datos",
    summary: "La tarea se implementa en las capas que toca: una pantalla nueva puede terminar en un servicio y en una tabla.",
    tech: [
      { name: "React", evidence: "professional" },
      { name: "Next.js", evidence: "professional" },
      { name: "TypeScript", evidence: "professional" },
      { name: "Angular", evidence: "professional" },
      { name: "SDKs y librerías internas", evidence: "professional", quote: "SDKs y librerías internas" },
      { name: "Atomic Design", evidence: "professional", quote: "Atomic Design" },
      { name: "Form.io", evidence: "professional" },
      { name: "Prismic", evidence: "professional" },
      { name: "Microfrontends", evidence: "complementary" },
      { name: "Java", evidence: "professional" },
      { name: "Spring Boot", evidence: "professional" },
      { name: "Node.js", evidence: "professional" },
      { name: "Express", evidence: "professional" },
      { name: "Oracle", evidence: "professional" },
      { name: "PL/SQL", evidence: "professional" },
      { name: "MongoDB", evidence: "professional" },
      { name: "MySQL", evidence: "professional" },
      { name: "Prisma", evidence: "professional" },
      { name: "Mongoose", evidence: "professional" },
    ],
    cv: [
      "Diseño y desarrollo de aplicaciones frontend con React, Next.js y TypeScript, aplicando arquitectura modular, componentes reutilizables y principios de Atomic Design.",
      "Diseño, implementación y mantenimiento de SDKs y librerías internas para estandarizar componentes, funcionalidades y procesos entre múltiples aplicaciones.",
      "Desarrollo y mantenimiento de servicios y lógica de negocio con Java Spring Boot e integración de APIs REST.",
      "Consultas, lógica y mantenimiento de información en Oracle mediante SQL y PL/SQL, además de trabajo con MongoDB.",
    ],
    reference: [],
    nodes: ["react-apps", "angular-apps", "mfe", "sdk", "formio", "prismic", "spring", "node", "oracle", "mongo", "orm"],
    output: "Funcionalidad implementada en frontend, servicios y datos.",
  },
  {
    id: "integracion",
    title: "Integración y seguridad",
    tools: "REST · Service Bus · Identidad",
    summary: "Las capas se conectan por contratos: APIs REST, mensajes entre sistemas y permisos que se comprueban en cliente y servidor.",
    tech: [
      { name: "REST", evidence: "professional" },
      { name: "Service Bus", evidence: "professional" },
      { name: "Usuarios y permisos", evidence: "professional", quote: "módulos de usuarios, permisos" },
      { name: "Swagger", evidence: "skill" },
      { name: "SSO / OIDC", evidence: "reference" },
      { name: "Sesión y expiración", evidence: "reference" },
      { name: "API gateway", evidence: "reference" },
    ],
    cv: [
      "Mantenimiento de la sincronización e integración entre múltiples cores y sistemas mediante APIs REST, integraciones y Service Bus, asegurando consistencia en el intercambio de información y continuidad de procesos.",
      "Implementación de módulos de usuarios, permisos, trazabilidad y gestión de información.",
    ],
    reference: ["Inicio de sesión único entre aplicaciones y logout coordinado", "Validación de sesión o token en cada servicio", "Cola de mensajes fallidos (DLQ) con reprocesamiento"],
    nodes: ["rest", "servicebus", "cores", "permissions", "idp", "session", "gateway", "dlq"],
    output: "Contratos y permisos aplicados de extremo a extremo.",
  },
  {
    id: "calidad",
    title: "Validación y calidad",
    tools: "QA · Testing",
    summary: "El cambio se valida en lo técnico y en lo funcional antes de salir: contratos, pruebas y revisión con QA.",
    tech: [
      { name: "Coordinación con QA", evidence: "professional", quote: "trabajo conjunto con equipos Backend, QA y DevOps" },
      { name: "Swagger", evidence: "skill" },
      { name: "Postman", evidence: "skill" },
      { name: "Jest", evidence: "skill" },
      { name: "JUnit", evidence: "skill" },
      { name: "Playwright · axe-core", evidence: "demo" },
    ],
    cv: ["Coordinación de releases y trabajo conjunto con equipos Backend, QA y DevOps."],
    reference: ["Pruebas de contrato de API por entorno", "Validaciones de seguridad antes de la salida"],
    nodes: ["unit", "swagger", "postman", "e2e"],
    output: "Cambio validado técnica y funcionalmente.",
  },
  {
    id: "entrega",
    title: "Entrega y operación",
    tools: "CI/CD · Release",
    summary: "El cambio sale a producción de forma coordinada y se sigue en operación.",
    tech: [
      { name: "Azure DevOps", evidence: "professional" },
      { name: "Releases coordinados", evidence: "professional", quote: "Coordinación de releases" },
      { name: "Pipeline CI (este portafolio)", evidence: "demo" },
      { name: "Logs centralizados y trazas", evidence: "reference" },
    ],
    cv: ["Coordinación de releases y trabajo conjunto con equipos Backend, QA y DevOps."],
    reference: ["Build y artefactos por pipeline", "Despliegue por ambiente con aprobación", "Monitoreo y seguimiento de incidencias"],
    nodes: ["ci", "releases", "heartbeat", "logs", "tracing"],
    output: "Cambio en producción, trazable desde su definición.",
  },
];
