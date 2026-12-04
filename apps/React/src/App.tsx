import { Tabs } from "./components/tabs/Tabs";
import { CaseStudy } from "./components/CaseStudy";
import { Card } from "./components/ui/Card";
import { CompoundTabsDemo, compoundTabsCode } from "./demos/CompoundTabsDemo";
import { DeferredFilter, deferredFilterCode } from "./demos/DeferredFilter";
import { ResilientPanel, resilientPanelCode } from "./demos/ResilientPanel";
import { SECTIONS, useHost, type SectionId } from "./host/context";

const CONCEPTS = [
  ["Component Composition", "Compound Components (Tabs) y slots vía children"],
  ["Custom Hooks", "useControllableState, useRenderCount, useHost"],
  ["Context API", "TabsContext y HostContext con `use()` de React 19"],
  ["Controlled Components", "Tabs en modo controlado y no controlado"],
  ["Render Optimization", "memo + useMemo + useDeferredValue"],
  ["Lazy Loading + Suspense", "React.lazy y `use(promise)`"],
  ["Error Boundaries", "Aislamiento y recuperación con reporte al host"],
  ["TypeScript avanzado", "Componentes genéricos, `as const`, uniones discriminadas"],
];

function Overview() {
  const { setSection } = useHost();
  return (
    <div className="grid gap-10">
      <header>
        <p className="pf-eyebrow">React 19 · Laboratorio</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-4xl">Component Engineering</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Interfaces construidas como sistemas: componentes componibles, estado predecible y fallos aislados. Cada concepto se demuestra con código
          ejecutable en esta misma aplicación.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => setSection("cases")} className="min-h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            Ver casos técnicos
          </button>
          <button type="button" onClick={() => setSection("architecture")} className="min-h-10 rounded-full border border-border-strong px-5 text-sm text-foreground hover:bg-surface-2">
            Arquitectura de la app
          </button>
        </div>
      </header>
      <section aria-labelledby="concepts">
        <h2 id="concepts" className="pf-eyebrow">Qué demuestra</h2>
        <ul className="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          {CONCEPTS.map(([title, how]) => (
            <li key={title} className="bg-surface p-4">
              <p className="font-medium text-foreground">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{how}</p>
            </li>
          ))}
        </ul>
      </section>
      <Card>
        <p className="pf-eyebrow">Nota de integridad</p>
        <p className="mt-2 text-sm text-foreground">
          React es la fortaleza principal documentada en la trayectoria profesional. Este laboratorio es una demostración técnica propia: no
          reproduce código de clientes.
        </p>
      </Card>
    </div>
  );
}

function Cases() {
  return (
    <div className="grid gap-8">
      <header>
        <p className="pf-eyebrow">Casos técnicos</p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Tres decisiones, tres demostraciones</h1>
      </header>
      <Tabs.Root defaultValue="tabs">
        <Tabs.List label="Casos técnicos de React" className="border-b border-border pb-3">
          <Tabs.Trigger value="tabs">Compound components</Tabs.Trigger>
          <Tabs.Trigger value="deferred">Render diferido</Tabs.Trigger>
          <Tabs.Trigger value="resilience">Suspense y errores</Tabs.Trigger>
        </Tabs.List>
        <div className="mt-6">
          <Tabs.Panel value="tabs">
            <CaseStudy
              title="Compound components"
              demo={<CompoundTabsDemo />}
              code={compoundTabsCode}
              info={{
                problem: "Los componentes configurados con decenas de props se vuelven rígidos y difíciles de extender.",
                context: "Librerías internas consumidas por varias aplicaciones con necesidades de maquetación distintas.",
                constraints: ["API estable para los consumidores", "Accesibilidad completa por defecto", "Soporte controlado y no controlado"],
                decision: "Compound components con Context privado y un hook useControllableState genérico.",
                advantages: ["El consumidor compone la estructura", "Accesibilidad encapsulada", "Tipado del valor con genéricos"],
                limitations: ["Los subcomponentes dependen del Root (error explícito si faltan)", "Más archivos que un componente monolítico"],
                alternatives: ["Props de configuración (array de items): menos flexible", "Render props: más verboso para el consumidor"],
              }}
            />
          </Tabs.Panel>
          <Tabs.Panel value="deferred">
            <CaseStudy
              title="Render diferido"
              demo={<DeferredFilter />}
              code={deferredFilterCode}
              info={{
                problem: "Filtrar listas grandes en cada pulsación bloquea el hilo principal y degrada INP.",
                context: "Catálogos y tablas con miles de filas en aplicaciones corporativas.",
                constraints: ["Sin dependencias adicionales", "El input debe responder en cada tecla"],
                decision: "useDeferredValue para separar la urgencia del input del render de la lista, más memo y useMemo.",
                advantages: ["Render interrumpible", "Sin debounce arbitrario", "Feedback visual de datos obsoletos"],
                limitations: ["No reduce el trabajo total, sólo lo prioriza", "Para decenas de miles de filas conviene virtualizar (ver Svelte)"],
                alternatives: ["Debounce: añade latencia fija", "Web Worker: complejidad de serialización", "Virtualización: complementaria"],
              }}
            />
          </Tabs.Panel>
          <Tabs.Panel value="resilience">
            <CaseStudy
              title="Suspense y errores"
              demo={<ResilientPanel />}
              code={resilientPanelCode}
              info={{
                problem: "Un fallo en un widget no debe tumbar la pantalla completa, y el código pesado no debe estar en el bundle inicial.",
                context: "Paneles secundarios (inspectores, reportes) que no todos los usuarios abren.",
                constraints: ["Estado de carga explícito", "Recuperación sin recargar la página", "Trazabilidad del error"],
                decision: "React.lazy + Suspense para el código, use(promise) para los datos y Error Boundary con reporte al host.",
                advantages: ["Chunk separado en el build", "Fallo aislado y recuperable", "Errores visibles en el bus del host"],
                limitations: ["Los boundaries no capturan errores de manejadores de eventos ni asíncronos"],
                alternatives: ["try/catch en cada componente: no captura errores de render", "Carga eager: penaliza el bundle inicial"],
              }}
            />
          </Tabs.Panel>
        </div>
      </Tabs.Root>
    </div>
  );
}

const TREE = `apps/React/src
├── host/HostProvider.tsx      # conexión con el host (contracts) + sección activa
├── hooks/                     # useControllableState<T>, useRenderCount
├── components/
│   ├── tabs/Tabs.tsx          # compound component accesible y genérico
│   ├── CaseStudy.tsx          # plantilla de caso técnico (común a los 4 frameworks)
│   └── ui/                    # Button, Card sobre design tokens
├── demos/                     # casos ejecutables (lazy, Suspense, ErrorBoundary…)
└── styles/app.css             # tokens + Tailwind v4 + marca del frame`;

function Architecture() {
  return (
    <div className="grid gap-8">
      <header>
        <p className="pf-eyebrow">Arquitectura</p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Estructura y flujo de datos</h1>
      </header>
      <pre className="pf-code">{TREE}</pre>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Host → App", "HostProvider recibe NAVIGATE y THEME. La sección activa es estado de React; el tema lo aplican los tokens vía data-theme."],
          ["App → Host", "Cambios de sección (ROUTE), interacciones de las demos (INTERACTION) y errores capturados (FRAME_ERROR)."],
          ["Estilos", "Tailwind v4 sobre tokens compartidos; la app sólo redefine --color-brand. Sin CSS global propio."],
        ].map(([t, d]) => (
          <Card key={t}>
            <h2 className="font-semibold text-foreground">{t}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

const VIEWS: Record<SectionId, () => React.JSX.Element> = { overview: Overview, cases: Cases, architecture: Architecture };

export default function App() {
  const { section, setSection, embedded } = useHost();
  const View = VIEWS[section];
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      {/* En modo standalone la app muestra su propia navegación; embebida, la gestiona el host. */}
      {!embedded ? (
        <nav aria-label="Secciones" className="mb-8 flex gap-1 overflow-x-auto border-b border-border pb-3">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={section === s.id ? "page" : undefined}
              onClick={() => setSection(s.id)}
              className={`min-h-10 whitespace-nowrap rounded-full px-4 text-sm ${section === s.id ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2"}`}
            >
              {s.label}
            </button>
          ))}
        </nav>
      ) : null}
      <main key={section} className="pf-enter">
        <View />
      </main>
    </div>
  );
}
