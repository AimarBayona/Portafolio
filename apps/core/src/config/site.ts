import { resolveFrameUrls, type PortfolioFrameId } from "@portfolio/contracts";

/**
 * Configuración de despliegue. Las variables NEXT_PUBLIC_* se resuelven en build;
 * los valores por defecto corresponden al entorno local de `pnpm dev`.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const FRAME_URLS: Record<PortfolioFrameId, string> = resolveFrameUrls({
  // Acceso literal a cada variable: Next.js sólo inlinea `process.env.NEXT_PUBLIC_X` escrito así.
  react: process.env.NEXT_PUBLIC_FRAME_URL_REACT,
  angular: process.env.NEXT_PUBLIC_FRAME_URL_ANGULAR,
  vue: process.env.NEXT_PUBLIC_FRAME_URL_VUE,
  svelte: process.env.NEXT_PUBLIC_FRAME_URL_SVELTE,
});

/** CV en PDF: copia del original sin los datos de contacto de las referencias («disponibles a solicitud»). */
export const CV_PDF = { href: "/documents/CV_Aimar_Bayona.pdf", fileName: "CV_Aimar_Bayona.pdf", size: "123 kB" } as const;

/** Intervalo del latido FRAME_PING → FRAME_PONG una vez conectado. */
export const FRAME_HEARTBEAT_MS = 10_000;

/** Tiempo máximo para completar el handshake antes de mostrar el estado de error. */
export const FRAME_HANDSHAKE_TIMEOUT_MS = 12_000;

export type NavItem = {
  href: string;
  label: string;
  /** Rutas hijas que también lo marcan como activo. */
  also?: readonly string[];
  /** Descripción corta para la navegación lateral y el panel contextual. */
  hint?: string;
};

/**
 * Navegación principal, en el orden en que un evaluador técnico la recorre: evidencia
 * (proyectos, trayectoria) → especializaciones (React primero, Angular segundo) → resto del
 * laboratorio → inspección del sistema. Las anclas de la portada (`/#…`) se marcan por scrollspy.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/projects", label: "Proyectos", hint: "Problema, arquitectura y decisiones por proyecto" },
  { href: "/#experiencia", label: "Experiencia", hint: "Trayectoria documentada en el CV" },
  { href: "/lab/react", label: "React", hint: "Componentes, estado, rendimiento, resiliencia y formularios" },
  { href: "/lab/angular", label: "Angular", hint: "Signals, DI, RxJS, formularios reactivos y rutas" },
  { href: "/lab", label: "Laboratorio", hint: "Los cuatro microfrontends y su protocolo", also: ["/lab/vue", "/lab/svelte", "/lab/monitor", "/lab/integration"] },
  { href: "/engineering", label: "Ingeniería", hint: "Frontend, servicios, datos y ADRs", also: ["/architecture"] },
  { href: "/cockpit", label: "Cockpit", hint: "Caso real: consola, BFF, microservicio, Oracle, MongoDB e IA" },
];

/** Destinos de segundo nivel: menú móvil, barra lateral y pie (en escritorio, CV es el CTA de cabecera). */
export const NAV_SECONDARY: readonly NavItem[] = [
  { href: "/workspace", label: "Workspace", hint: "Computadora virtual: varias apps, pantalla dividida y preferencias por app" },
  { href: "/?recorridos", label: "Recorridos guiados", hint: "Opcionales: reclutador (5 min) o desarrollador (15 min)" },
  { href: "/responsive", label: "Responsive Lab", hint: "El sitio real en smartphone, tablet, laptop, desktop y TV" },
  { href: "/sdk-playground", label: "SDK Playground", hint: "Contrato, validación, estados y eventos de un componente compartido" },
  { href: "/design-system", label: "Design System", hint: "Tokens y componentes inspeccionables" },
  { href: "/ai-workflow", label: "IA en el flujo de trabajo", hint: "Dónde interviene la asistencia y dónde decide el ingeniero" },
  { href: "/architecture", label: "Arquitectura y ADRs", hint: "Decisiones documentadas con alternativas" },
  { href: "/settings", label: "Configuración", hint: "Layout, apariencia, accesibilidad y experiencia" },
  { href: "/#contacto", label: "Contacto", hint: "Correo, teléfono y CV" },
  { href: "/cv", label: "CV", hint: "Versión web e impresión" },
];

/** Comprueba si `href` es la ruta actual o una de sus hijas. */
export const isUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/**
 * Entrada activa: la coincidencia más específica (así `/lab/react` marca «React» y no
 * «Laboratorio»). Las anclas de portada se resuelven aparte, por scrollspy.
 */
export function matchNav(pathname: string, items: readonly NavItem[]): string | null {
  let best: { href: string; len: number } | null = null;
  for (const item of items) {
    if (item.href.startsWith("/#")) continue;
    for (const h of [item.href, ...(item.also ?? [])]) {
      if (isUnder(pathname, h) && (!best || h.length > best.len)) best = { href: item.href, len: h.length };
    }
  }
  return best?.href ?? null;
}
