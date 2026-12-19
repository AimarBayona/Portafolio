import type { LabGuide } from "@portfolio/onboarding/kit";
import type { Tour } from "@portfolio/onboarding";
import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import type { SectionId } from "./host";

/** Recorridos del laboratorio Vue. Cada paso vive en una sección y señala un elemento real. */
export const VUE_INTRO_TOUR = "vue-intro";

export const VUE_TOURS: Tour[] = [
  {
    id: VUE_INTRO_TOUR,
    audience: "lab",
    title: "Primeros pasos en Vue",
    description: "Qué demuestra el laboratorio y dónde verlo",
    minutes: 2,
    steps: [
      { id: "hero", route: "overview", target: "main h1", title: "Reactive Composition Studio", body: "Estado derivado en lugar de estado sincronizado: formularios dirigidos por esquema, composables reutilizables y decisiones de reactividad medidas." },
      { id: "concepts", route: "overview", target: "#concepts", title: "Qué demuestra", body: "Cada concepto indica dónde se aplica en el código: Composition API, composables, computed, watchers, slots, componentes asíncronos y plugin." },
      { id: "cases", route: "cases", target: "main [role='tablist']", title: "Tres casos técnicos", body: "Formulario por esquema, componentes asíncronos y reactividad medida. Cada caso explica problema, decisión, ventajas y límites junto a la demo.", hint: "Cambia de pestaña para ver los otros casos." },
      { id: "architecture", route: "architecture", target: "main pre", title: "Estructura real", body: "El árbol corresponde a las carpetas del laboratorio; debajo, cómo fluyen navegación, tema y errores entre la app y el portafolio." },
    ],
  },
  {
    id: "vue-cases",
    audience: "lab",
    title: "Casos técnicos de Vue",
    description: "Formularios por esquema, carga diferida y reactividad",
    minutes: 2,
    context: "cases",
    steps: [
      { id: "tabs", route: "cases", target: "main [role='tablist']", title: "Pestañas accesibles", body: "PTabs usa slots con nombre y navegación con flechas; las demos secundarias se cargan al abrir su pestaña." },
      { id: "panel", route: "cases", target: "main [role='tabpanel']", title: "Demo y decisión", body: "Visibilidad, errores y payload del formulario son computed; el borrador se guarda con un composable aparte.", hint: "Rellena el formulario y recarga: el borrador se conserva." },
    ],
  },
  {
    id: "vue-architecture",
    audience: "lab",
    title: "Arquitectura del laboratorio",
    description: "Plugin, provide/inject y flujo de mensajes",
    minutes: 1,
    context: "architecture",
    steps: [
      { id: "tree", route: "architecture", target: "main pre", title: "Carpetas y responsabilidades", body: "host, composables, components, demos y views: cada carpeta tiene una responsabilidad." },
      { id: "flow", route: "architecture", target: "[data-tour='flow']", title: "Flujo de datos", body: "El plugin recibe navegación y tema; un watcher informa de la sección activa y los errores llegan al portafolio." },
    ],
  },
];

const CONTEXT: Partial<Record<SectionId, string>> = { cases: "vue-cases", architecture: "vue-architecture" };

/** Monta el kit de onboarding compartido tras el primer render (carga diferida). */
export function useLabGuide(section: Ref<SectionId>, embedded: boolean) {
  let guide: LabGuide | null = null;
  let disposed = false;
  onMounted(async () => {
    const { mountLabGuide } = await import("@portfolio/onboarding/kit");
    if (disposed) return;
    guide = mountLabGuide({
      lab: "vue",
      labName: "Vue Reactive Composition Studio",
      tours: VUE_TOURS,
      introTour: VUE_INTRO_TOUR,
      getRoute: () => section.value,
      navigate: (r) => {
        section.value = r as SectionId;
      },
      onRouteChange: (listener) => watch(section, () => listener(), { flush: "post" }),
      embedded,
      contextOf: (r) => CONTEXT[r as SectionId],
      defaultTemplate: "glass",
    });
  });
  onBeforeUnmount(() => {
    disposed = true;
    guide?.destroy();
  });
}
