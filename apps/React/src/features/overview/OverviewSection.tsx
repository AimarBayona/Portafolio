import { useHost, type SectionId } from "../../host/context";

const LABS: { id: SectionId; title: string; shows: string; apis: string }[] = [
  {
    id: "components",
    title: "Componentes",
    shows: "Playground de Tabs y Popover: props editables, eventos emitidos con hora, estado y código fuente.",
    apis: "compound components · Context · useControllableState · createPortal · ref como prop · genéricos",
  },
  {
    id: "state",
    title: "Estado",
    shows: "El mismo carrito con Context y con un store externo; contadores de render por componente.",
    apis: "useReducer · useSyncExternalStore · selectores · sessionStorage · BroadcastChannel",
  },
  {
    id: "performance",
    title: "Rendimiento",
    shows: "Banco de pruebas con listas de hasta 10 000 filas; cada configuración se mide en este navegador.",
    apis: "<Profiler> · memo · useMemo · useCallback · useDeferredValue · virtualización propia · lazy",
  },
  {
    id: "resilience",
    title: "Resiliencia",
    shows: "Widgets independientes con fallos provocables, reintentos con backoff y recuperación sin recargar.",
    apis: "Error Boundary · Suspense · use(promise) · AbortController · reportError al host",
  },
  {
    id: "forms",
    title: "Formularios",
    shows: "Formulario en tres pasos validado por un esquema tipado escrito a mano, con validación asíncrona simulada.",
    apis: "validador con inferencia de tipos · dirty/touched · aria-invalid · foco al primer error",
  },
  {
    id: "architecture",
    title: "Arquitectura",
    shows: "Árbol de carpetas generado desde los archivos reales, responsabilidades y estrategia de pruebas.",
    apis: "import.meta.glob · organización por feature · adaptador del host",
  },
];

export default function OverviewSection() {
  const { setSection, reportInteraction } = useHost();
  return (
    <div className="grid gap-8">
      <header>
        <p className="pf-eyebrow">React 19 · TypeScript strict · Vite 8</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">React Engineering Lab</h1>
        <p className="mt-4 max-w-2xl text-[0.9375rem] text-muted-foreground">
          Seis laboratorios ejecutables. Cada demo tiene tres zonas: <strong className="text-foreground">Preview</strong> (se puede manipular),{" "}
          <strong className="text-foreground">Inspector</strong> (props, eventos, estado o mediciones en vivo) e{" "}
          <strong className="text-foreground">Implementación</strong> (el archivo fuente que se está ejecutando, importado con <code>?raw</code>).
          Sin librerías de UI, estado, formularios ni virtualización: sólo React y APIs del navegador.
        </p>
      </header>

      <nav aria-label="Índice de laboratorios">
        <ol className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
          {LABS.map((lab, i) => (
            <li key={lab.id} className="bg-surface">
              <button
                type="button"
                onClick={() => {
                  setSection(lab.id);
                  reportInteraction("overview-open-lab", lab.id);
                }}
                className="grid h-full w-full gap-1 p-4 text-left hover:bg-surface-2"
              >
                <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-medium text-foreground">{lab.title}</span>
                <span className="text-sm text-muted-foreground">{lab.shows}</span>
                <span className="mt-1 font-mono text-[0.6875rem] text-muted-foreground">{lab.apis}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
        <p className="text-foreground">
          <span className="pf-eyebrow block">Qué es medición y qué es simulación</span>
          Duraciones, commits y renders se miden en este navegador con <code>&lt;Profiler&gt;</code> y <code>performance.now()</code>. Las latencias
          de red y las validaciones remotas son simuladas y se indican como tales.
        </p>
        <p className="text-foreground">
          <span className="pf-eyebrow block">Alcance</span>
          Demostración técnica propia, construida para este portafolio. No reproduce código de clientes ni datos reales.
        </p>
      </div>
    </div>
  );
}
