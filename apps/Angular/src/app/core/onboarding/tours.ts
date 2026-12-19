import type { Tour } from '@portfolio/onboarding';

/**
 * Recorridos del laboratorio Angular. Cada paso vive en una ruta de primer nivel y señala un
 * elemento real de esa página (ids y componentes existentes); si el elemento no está, el
 * paso se muestra centrado.
 */
export const ANGULAR_INTRO_TOUR = 'angular-intro';

export const ANGULAR_TOURS: Tour[] = [
  {
    id: ANGULAR_INTRO_TOUR,
    audience: 'lab',
    title: 'Primeros pasos en Angular',
    description: 'Qué contiene el laboratorio y por dónde empezar',
    minutes: 3,
    steps: [
      {
        id: 'overview',
        route: 'overview',
        target: 'main h1',
        title: 'Angular a escala de equipo',
        body: 'Este laboratorio reúne las piezas de una aplicación empresarial: componentes standalone, Signals, inyección de dependencias, RxJS, formularios reactivos y routing con guards.',
      },
      {
        id: 'labs',
        route: 'overview',
        target: '#ov-labs',
        title: 'Mapa de laboratorios',
        body: 'Cada tarjeta abre una sección con su demo, el estado en vivo, la decisión técnica y el código real.',
        hint: 'Elige cualquier laboratorio cuando termines el recorrido.',
      },
      {
        id: 'signals',
        route: 'signals',
        target: 'app-plan-picker',
        title: 'Estado con Signals',
        body: 'El resumen del pedido se deriva del plan elegido con computed: sin suscripciones manuales ni detección de cambios global.',
        hint: 'Cambia el plan y observa el resumen.',
      },
      {
        id: 'di',
        route: 'di',
        target: '#di-scopes',
        title: 'Inyección de dependencias',
        body: 'Dos sondas comparan un servicio de root con uno provisto en el componente: mismo token, instancias distintas según el injector.',
      },
      {
        id: 'rxjs',
        route: 'rxjs',
        target: '#rx-search',
        title: 'Flujos RxJS inspeccionables',
        body: 'La búsqueda combina debounce, switchMap, retry y catchError sobre una API simulada con latencia y tasa de error configurables.',
        hint: 'Escribe un término y sube la tasa de error.',
      },
    ],
  },
  {
    id: 'angular-state',
    audience: 'lab',
    title: 'Signals e inyección de dependencias',
    description: 'Estado derivado y proveedores intercambiables',
    minutes: 2,
    context: 'signals',
    steps: [
      { id: 'picker', route: 'signals', target: 'app-plan-picker', title: 'Selección de plan', body: 'El estado del borrador vive en un store basado en signals.' },
      { id: 'summary', route: 'signals', target: 'app-order-summary', title: 'Resumen derivado', body: 'Lo derivado es computed y la cantidad es un linkedSignal: editable, pero dependiente del plan elegido.' },
      { id: 'scopes', route: 'di', target: '#di-scopes', title: 'Root frente a componente', body: 'Cada sonda muestra qué instancia recibe según dónde se provee el servicio.' },
      { id: 'swap', route: 'di', target: '#di-swap', title: 'Política intercambiable', body: 'Un injector hijo sustituye PRICING_POLICY sin tocar el componente que la consume.' },
    ],
  },
  {
    id: 'angular-rxjs',
    audience: 'lab',
    title: 'RxJS en la práctica',
    description: 'Búsqueda, operadores de aplanamiento y diagrama de canicas',
    minutes: 2,
    context: 'rxjs',
    steps: [
      { id: 'search', route: 'rxjs', target: '#rx-search', title: 'Búsqueda resiliente', body: 'Las peticiones obsoletas se cancelan con switchMap y los fallos se reintentan antes de mostrarse.' },
      { id: 'flat', route: 'rxjs', target: '#rx-flat', title: 'Cuatro estrategias', body: 'switchMap, mergeMap, concatMap y exhaustMap reciben los mismos eventos: compara qué peticiones sobreviven.', hint: 'Pulsa «Emitir 4 peticiones» y compara los carriles.' },
      { id: 'marbles', route: 'rxjs', target: 'app-marble-timeline', title: 'Línea de tiempo', body: 'Cada etapa del flujo queda registrada para inspeccionar el orden real de los eventos.' },
    ],
  },
  {
    id: 'angular-forms',
    audience: 'lab',
    title: 'Formularios y routing',
    description: 'Formulario tipado por esquema, guards y lazy loading',
    minutes: 2,
    context: 'forms',
    steps: [
      { id: 'form', route: 'forms', target: 'main form', title: 'Formulario por esquema', body: 'Los campos se generan desde un esquema tipado, con validadores de campo, de grupo (rango de fechas) y de FormArray (contacto principal único).', hint: 'Envía el formulario vacío: el foco va al primer error.' },
      { id: 'routing', route: 'routing', target: 'main h1', title: 'Rutas, guards y resolvers', body: 'Rutas lazy protegidas por guards funcionales y un resolver que carga los datos antes de activar la vista.' },
      { id: 'dashboard', route: 'dashboard', target: 'main h1', title: 'Panel en vivo', body: 'Signals y RxJS combinados: ventana deslizante sobre un flujo de despliegues simulado.' },
    ],
  },
  {
    id: 'angular-architecture',
    audience: 'lab',
    title: 'Arquitectura del laboratorio',
    description: 'Capas, estructura real e integración con el portafolio',
    minutes: 2,
    context: 'architecture',
    steps: [
      { id: 'layers', route: 'architecture', target: '#arch-layers', title: 'Capas', body: 'Organización por feature: la lógica no conoce la vista y las dependencias apuntan hacia core y shared, nunca al revés.' },
      { id: 'tree', route: 'architecture', target: '#arch-tree', title: 'Estructura real', body: 'El árbol corresponde a las carpetas del repositorio.' },
      { id: 'flow', route: 'architecture', target: '#arch-flow', title: 'Integración con el host', body: 'Contrato tipado por postMessage: handshake, rutas, tema y registro compartido con React.' },
    ],
  },
];

const CONTEXT: Record<string, string> = {
  signals: 'angular-state',
  di: 'angular-state',
  rxjs: 'angular-rxjs',
  forms: 'angular-forms',
  routing: 'angular-forms',
  dashboard: 'angular-forms',
  architecture: 'angular-architecture',
};

export const angularTourFor = (route: string): string | undefined => CONTEXT[route];
