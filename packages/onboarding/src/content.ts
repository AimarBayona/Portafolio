import type { Tour } from "./schema";

/**
 * Recorridos del portafolio. Sólo señalan secciones que existen y describen lo que hay en
 * ellas: no anuncian funcionalidades pendientes (no hay recorrido de IA/MCP porque ese
 * laboratorio no está construido).
 */
export const TOURS: readonly Tour[] = [
  {
    id: "recruiter",
    audience: "recruiter",
    title: "Soy reclutador",
    description: "Perfil, experiencia documentada, proyectos y CV en pocos minutos.",
    minutes: 5,
    steps: [
      { id: "perfil", route: "/", target: "#hero-title", title: "Quién es", body: "Posicionamiento profesional y especialización. Todo el contenido profesional sale del CV; las demostraciones técnicas se marcan aparte." },
      { id: "experiencia", route: "/", target: "#experiencia", title: "Experiencia", body: "Trayectoria documentada: empresa, cargo, periodo, responsabilidades y stack de cada etapa." },
      { id: "proyectos", route: "/projects", target: "#prof-title", title: "Proyectos", body: "Proyectos profesionales separados de los laboratorios demostrativos. Cada ficha explica problema, arquitectura y decisiones." },
      { id: "cv", route: "/cv", target: "#cv-exp", title: "CV", body: "Versión web del CV, imprimible y descargable en PDF." },
      { id: "contacto", route: "/", target: "#contacto", title: "Contacto", body: "Correo, teléfono y enlaces profesionales." },
    ],
  },
  {
    id: "developer",
    audience: "developer",
    title: "Soy desarrollador",
    description: "Microfrontends, contratos postMessage, Workspace, ADRs y design system.",
    minutes: 15,
    steps: [
      { id: "lab", route: "/lab", target: "#protocolo", title: "Cuatro microfrontends", body: "React, Angular, Vue y Svelte desplegados por separado e integrados en este host Next.js mediante iframes y un protocolo postMessage tipado y versionado." },
      { id: "bus", route: "/lab/react", target: "main iframe", title: "Un laboratorio en vivo", body: "El iframe completa un handshake (FRAME_READY → HOST_READY). El inspector lateral muestra cada mensaje real, incluidos los rechazados por origin, versión o esquema.", minWidth: 768 },
      { id: "workspace", route: "/workspace", target: "#workspace-dock", title: "Workspace", body: "Abre varias apps a la vez en una computadora virtual: pestañas, historial, zoom, dispositivos, pantalla dividida y preferencias propias de cada app." },
      { id: "contrato", route: "/lab/integration", target: "#contrato", title: "Contrato de integración", body: "Tipos de mensaje, validación en ambos sentidos y límites conocidos de la integración." },
      { id: "adr", route: "/architecture", target: "#adr-title", title: "Decisiones documentadas", body: "ADRs con contexto, alternativas descartadas y consecuencias de cada decisión." },
      { id: "tokens", route: "/design-system", target: "#tokens-t", title: "Design system", body: "Tokens compartidos por los cinco frameworks, con puentes para Tailwind y Bootstrap." },
    ],
  },
];
