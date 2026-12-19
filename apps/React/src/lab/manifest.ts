import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { IconName } from "./icons";

/**
 * Manifiesto de navegación del laboratorio: única fuente de la barra lateral, las migas, la
 * búsqueda, los destinos del recorrido guiado y las secciones que se declaran al host.
 * Jerarquía: laboratorio → área → demo. Cada demo es un chunk propio (React.lazy).
 */
export type Demo = {
  id: string;
  title: string;
  /** Qué problema técnico resuelve, en una frase. */
  summary: string;
  /** Conceptos y APIs: alimentan la búsqueda y los chips de la tarjeta. */
  concepts: readonly string[];
  component: LazyExoticComponent<ComponentType>;
};

export type Area = {
  id: string;
  label: string;
  title: string;
  icon: IconName;
  intro: string;
  demos: readonly Demo[];
  /** Áreas relacionadas que se proponen al terminar. */
  related: readonly string[];
  /** Qué tipo de datos muestra el área (medido, simulado, requiere el portafolio). */
  note?: { kind: "measured" | "simulated" | "host"; text: string };
};

export type AreaGroup = { label: string; areas: readonly Area[] };

const named = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));

export const LAB = {
  name: "Component Engineering Studio",
  short: "React Lab",
  stack: "React 19 · TypeScript strict · Vite 8",
} as const;

export const GROUPS: readonly AreaGroup[] = [
  {
    label: "Construir interfaces",
    areas: [
      {
        id: "components",
        label: "Componentes",
        title: "APIs de componentes",
        icon: "blocks",
        intro:
          "Dos compound components propios, Tabs y Popover, expuestos como playground: composición por subcomponentes, Context privado, modo controlado y no controlado, portales, ref como prop y genéricos de TypeScript.",
        related: ["state", "forms"],
        demos: [
          {
            id: "tabs",
            title: "Tabs: compound component genérico",
            summary: "Props editables, eventos con hora y estado en vivo de un Tabs compuesto por subcomponentes.",
            concepts: ["compound components", "Context", "genéricos", "ref como prop"],
            component: named(() => import("../features/components/TabsPlayground"), "TabsPlayground"),
          },
          {
            id: "popover",
            title: "Popover: portal, foco y motivos de cierre",
            summary: "Portal frente a contenedor con overflow, gestión del foco y motivo de cada cierre.",
            concepts: ["createPortal", "foco", "useEffectEvent", "Escape", "clic exterior"],
            component: named(() => import("../features/components/PopoverPlayground"), "PopoverPlayground"),
          },
          {
            id: "modes",
            title: "Controlado y no controlado",
            summary: "La misma API en modo controlado y no controlado, lado a lado: sólo la instancia controlada puede cambiarse desde fuera.",
            concepts: ["controlled", "uncontrolled", "useControllableState", "custom hooks"],
            component: named(() => import("../features/components/CompoundTabsDemo"), "CompoundTabsDemo"),
          },
          {
            id: "edge-cases",
            title: "Casos límite",
            summary: "Un subcomponente fuera de su Root falla con un mensaje que indica cómo corregirlo, en lugar de fallar en silencio.",
            concepts: ["invariantes", "mensajes de error", "error boundaries"],
            component: named(() => import("../features/components/EdgeCases"), "EdgeCases"),
          },
        ],
      },
      {
        id: "forms",
        label: "Formularios",
        title: "Validación declarativa y accesible",
        icon: "form",
        intro:
          "Validador de esquemas escrito para este laboratorio, con inferencia de tipos, campos dependientes, validación asíncrona con cancelación y errores anunciados a tecnologías de asistencia.",
        related: ["components", "resilience"],
        note: { kind: "simulated", text: "La comprobación del correo usa una red simulada (600 ms): no se envía nada." },
        demos: [
          {
            id: "signup",
            title: "Formulario por pasos con esquema tipado",
            summary: "Tres pasos, campos dependientes y comprobación remota simulada con cancelación.",
            concepts: ["esquemas", "validación asíncrona", "AbortController", "aria-invalid", "foco al error"],
            component: named(() => import("../features/forms/SignupForm"), "SignupForm"),
          },
        ],
      },
    ],
  },
  {
    label: "Estado y datos",
    areas: [
      {
        id: "state",
        label: "Estado",
        title: "Dónde vive cada estado",
        icon: "flow",
        intro: "Estado local, derivado, Context y store externo conviviendo en la misma pantalla. Cada componente muestra cuántas veces ha hecho commit.",
        related: ["performance", "exchange"],
        demos: [
          {
            id: "context-vs-store",
            title: "Context frente a store externo",
            summary: "El mismo carrito con Context y con useSyncExternalStore; contadores de render por componente.",
            concepts: ["useReducer", "useSyncExternalStore", "selectores", "sessionStorage", "BroadcastChannel"],
            component: named(() => import("../features/state/StateLab"), "StateLab"),
          },
        ],
      },
      {
        id: "exchange",
        label: "Intercambio con Angular",
        title: "Registro compartido con Angular",
        icon: "exchange",
        intro: "React y Angular editan el mismo registro a través del host, con control de revisión y validación en ambos lados.",
        related: ["state", "architecture"],
        note: { kind: "host", text: "Necesita el portafolio: el registro vive en el host y Angular lo edita desde su propio laboratorio." },
        demos: [
          {
            id: "shared-record",
            title: "Registro compartido con Angular",
            summary: "Formulario controlado que propone cambios al host y resuelve conflictos de revisión.",
            concepts: ["postMessage", "RECORD_PUSH", "revisiones", "conflictos"],
            component: lazy(() => import("../features/exchange/ExchangeSection")),
          },
        ],
      },
    ],
  },
  {
    label: "Calidad en ejecución",
    areas: [
      {
        id: "performance",
        label: "Rendimiento",
        title: "Medir antes de optimizar",
        icon: "gauge",
        intro:
          "Todas las cifras se calculan en tu navegador al pulsar los controles, con <Profiler> y performance.now(). Dependen del dispositivo, de la carga del sistema y del tipo de build.",
        related: ["state", "resilience"],
        note: { kind: "measured", text: "Cifras medidas en este navegador al pulsar los controles; varían con el dispositivo y el build." },
        demos: [
          {
            id: "bench",
            title: "Banco de pruebas de render",
            summary: "Listas de hasta 10 000 filas: activa memo, useDeferredValue o virtualización y compara.",
            concepts: ["Profiler", "memo", "useMemo", "useCallback", "virtualización"],
            component: named(() => import("../features/performance/Bench"), "Bench"),
          },
          {
            id: "deferred",
            title: "Input urgente, lista diferida",
            summary: "useDeferredValue mantiene el input fluido mientras la lista se recalcula.",
            concepts: ["useDeferredValue", "concurrent rendering", "Profiler"],
            component: named(() => import("../features/performance/DeferredFilter"), "DeferredFilter"),
          },
          {
            id: "lazy",
            title: "Suspense + React.lazy",
            summary: "Un panel en un chunk separado: la primera carga incluye la descarga; las siguientes reutilizan el módulo.",
            concepts: ["React.lazy", "Suspense", "code splitting"],
            component: named(() => import("../features/performance/LazyProbe"), "LazyProbe"),
          },
        ],
      },
      {
        id: "resilience",
        label: "Resiliencia",
        title: "Que un fallo no se propague",
        icon: "shield",
        intro: "Error Boundaries, Suspense y estados de carga, vacío y error explícitos. Los errores capturados se envían al host como FRAME_ERROR no fatal.",
        related: ["performance", "forms"],
        note: { kind: "simulated", text: "Los fallos se provocan a propósito sobre un servicio simulado; la recuperación es real." },
        demos: [
          {
            id: "isolation",
            title: "Fallos aislados",
            summary: "Widgets independientes con fallos provocables, reintentos con backoff y recuperación sin recargar.",
            concepts: ["Error Boundary", "Suspense", "use(promise)", "reintentos", "backoff"],
            component: named(() => import("../features/resilience/ResilienceSection"), "ResilienceLab"),
          },
        ],
      },
    ],
  },
  {
    label: "Sistema",
    areas: [
      {
        id: "architecture",
        label: "Arquitectura",
        title: "Organización por feature",
        icon: "tree",
        intro: "Árbol de carpetas generado en el build desde los archivos reales, con responsabilidades por capa y estrategia de pruebas.",
        related: ["components", "exchange"],
        demos: [
          {
            id: "feature-tree",
            title: "Organización por feature",
            summary: "Explora el código fuente real de esta aplicación, archivo por archivo.",
            concepts: ["import.meta.glob", "feature folders", "capas", "pruebas"],
            component: lazy(() => import("../features/architecture/ArchitectureSection")),
          },
        ],
      },
    ],
  },
];

export const AREAS: readonly Area[] = GROUPS.flatMap((g) => g.areas);

/** Sección de inicio declarada al host (compatibilidad con el hash `#overview`). */
export const HOME_SECTION = "overview";

export type Resolved =
  | { kind: "home" }
  | { kind: "area"; area: Area }
  | { kind: "demo"; area: Area; demo: Demo }
  | { kind: "not-found"; path: string };

/**
 * Resuelve una ruta. Un área con una sola demo muestra la demo directamente (su ruta
 * canónica es la del área): nada de pantallas intermedias con un único enlace.
 */
export function resolve(path: string): Resolved {
  if (path === "" || path === HOME_SECTION) return { kind: "home" };
  const [areaId, demoId, ...rest] = path.split("/");
  const area = AREAS.find((a) => a.id === areaId);
  if (!area || rest.length) return { kind: "not-found", path };
  if (!demoId) return area.demos.length === 1 ? { kind: "demo", area, demo: area.demos[0]! } : { kind: "area", area };
  const demo = area.demos.find((d) => d.id === demoId);
  return demo ? { kind: "demo", area, demo } : { kind: "not-found", path };
}

export function pathOf(r: Resolved): string {
  switch (r.kind) {
    case "home":
      return "";
    case "area":
      return r.area.id;
    case "demo":
      return r.area.demos.length === 1 ? r.area.id : `${r.area.id}/${r.demo.id}`;
    case "not-found":
      return r.path;
  }
}

export type Crumb = { path: string; label: string };

/** Migas dentro del laboratorio (sin la raíz): también viajan al host en ROUTE.trail. */
export function trailOf(r: Resolved): Crumb[] {
  if (r.kind === "home") return [];
  if (r.kind === "not-found") return [{ path: HOME_SECTION, label: "Ruta no encontrada" }];
  const area = { path: r.area.id, label: r.area.label };
  if (r.kind === "area" || r.area.demos.length === 1) return [area];
  return [area, { path: `${r.area.id}/${r.demo.id}`, label: r.demo.title }];
}

/** Orden de lectura lineal (todas las demos): anterior y siguiente. */
export const SEQUENCE: readonly { area: Area; demo: Demo }[] = AREAS.flatMap((area) => area.demos.map((demo) => ({ area, demo })));

export function neighbours(area: Area, demo: Demo) {
  const i = SEQUENCE.findIndex((s) => s.area.id === area.id && s.demo.id === demo.id);
  return { prev: SEQUENCE[i - 1] ?? null, next: SEQUENCE[i + 1] ?? null, index: i, total: SEQUENCE.length };
}

export const demoPath = (area: Area, demo: Demo) => (area.demos.length === 1 ? area.id : `${area.id}/${demo.id}`);

/** Secciones de primer nivel para FRAME_READY (máximo 12 según el protocolo). */
export const SECTIONS = [{ id: HOME_SECTION, label: "Inicio" }, ...AREAS.map((a) => ({ id: a.id, label: a.label }))];
