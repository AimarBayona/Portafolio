import type { Tour } from "@portfolio/onboarding";
import type { LabGuide } from "@portfolio/onboarding/kit";
import { onMount, untrack } from "svelte";
import type { HostState, SectionId } from "./host.svelte";

/** Recorridos del laboratorio Svelte. Cada paso vive en una sección y señala un elemento real. */
export const SVELTE_INTRO_TOUR = "svelte-intro";

export const SVELTE_TOURS: Tour[] = [
  {
    id: SVELTE_INTRO_TOUR,
    audience: "lab",
    title: "Primeros pasos en Svelte",
    description: "Qué demuestra el laboratorio y dónde verlo",
    minutes: 2,
    steps: [
      { id: "hero", route: "overview", target: "main h1", title: "Compiler & Reactivity Lab", body: "Hacer menos trabajo en lugar de hacerlo más rápido: reactividad compilada, DOM mínimo y código que sólo se descarga cuando se necesita." },
      { id: "concepts", route: "overview", target: "#concepts", title: "Qué demuestra", body: "Runes, $state.raw, snippets, clases reactivas, virtualización, transiciones y svelte:boundary, cada uno con su aplicación concreta." },
      { id: "cases", route: "cases", target: "main [role='tablist']", title: "Tres casos técnicos", body: "Lista virtualizada, transiciones con propósito y carga diferida con errores aislados. Cada caso explica problema, decisión y límites.", hint: "Cambia de pestaña con las flechas del teclado." },
      { id: "architecture", route: "architecture", target: "main pre", title: "Estructura real", body: "El árbol corresponde a las carpetas del laboratorio; debajo, cómo fluyen navegación, tema y errores con el portafolio." },
    ],
  },
  {
    id: "svelte-cases",
    audience: "lab",
    title: "Casos técnicos de Svelte",
    description: "Virtualización, movimiento y carga diferida",
    minutes: 2,
    context: "cases",
    steps: [
      { id: "tabs", route: "cases", target: "main [role='tablist']", title: "Pestañas accesibles", body: "Tabs se compone con snippets y se maneja con flechas, Inicio y Fin." },
      { id: "panel", route: "cases", target: "main [role='tabpanel']", title: "10 000 filas, pocas en el DOM", body: "La colección es $state.raw y el filtro un $derived: sólo se dibujan las filas visibles.", hint: "Escribe en el buscador y observa cuántas filas hay en el DOM." },
    ],
  },
  {
    id: "svelte-architecture",
    audience: "lab",
    title: "Arquitectura del laboratorio",
    description: "Estado del host en una clase reactiva",
    minutes: 1,
    context: "architecture",
    steps: [
      { id: "tree", route: "architecture", target: "main pre", title: "Carpetas y responsabilidades", body: "lib, demos y views: cada carpeta tiene una responsabilidad." },
      { id: "flow", route: "architecture", target: "[data-tour='flow']", title: "Flujo de datos", body: "HostState guarda la sección y la conexión en campos $state; los cambios de sección se informan al portafolio." },
    ],
  },
];

const CONTEXT: Partial<Record<SectionId, string>> = { cases: "svelte-cases", architecture: "svelte-architecture" };

/** Monta el kit de onboarding compartido tras el primer render (carga diferida). Llamar durante la inicialización del componente. */
export function useLabGuide(host: HostState) {
  const listeners = new Set<() => void>();
  // Los cambios de sección se notifican tras actualizar el DOM.
  $effect(() => {
    void host.section;
    untrack(() => listeners.forEach((l) => l()));
  });
  onMount(() => {
    let guide: LabGuide | null = null;
    let disposed = false;
    void import("@portfolio/onboarding/kit").then(({ mountLabGuide }) => {
      if (disposed) return;
      guide = mountLabGuide({
        lab: "svelte",
        labName: "Svelte Compiler & Reactivity Lab",
        tours: SVELTE_TOURS,
        introTour: SVELTE_INTRO_TOUR,
        getRoute: () => host.section,
        navigate: (r) => {
          host.section = r as SectionId;
        },
        onRouteChange: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        embedded: host.embedded,
        contextOf: (r) => CONTEXT[r as SectionId],
        defaultTemplate: "floating",
      });
    });
    return () => {
      disposed = true;
      guide?.destroy();
    };
  });
}
