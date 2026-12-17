import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { SECTIONS, useHost, type SectionId } from "./host/context";
import { ErrorBoundary } from "./shared/errors/ErrorBoundary";
import { Button } from "./shared/ui/Button";

/**
 * Cada sección es un chunk independiente (React.lazy): el bundle inicial sólo contiene el
 * shell, la conexión con el host y la UI compartida.
 */
const VIEWS: Record<SectionId, LazyExoticComponent<ComponentType>> = {
  overview: lazy(() => import("./features/overview/OverviewSection")),
  components: lazy(() => import("./features/components/ComponentsSection")),
  state: lazy(() => import("./features/state/StateSection")),
  performance: lazy(() => import("./features/performance/PerformanceSection")),
  resilience: lazy(() => import("./features/resilience/ResilienceSection")),
  forms: lazy(() => import("./features/forms/FormsSection")),
  architecture: lazy(() => import("./features/architecture/ArchitectureSection")),
  exchange: lazy(() => import("./features/exchange/ExchangeSection")),
};

function SectionSkeleton() {
  return (
    <div role="status" aria-label="Cargando sección" className="grid gap-4">
      <div className="pf-skeleton h-6 w-40" />
      <div className="pf-skeleton h-9 w-3/4" />
      <div className="pf-skeleton h-48" />
    </div>
  );
}

export default function App() {
  const { section, setSection, embedded, reportError } = useHost();
  const View = VIEWS[section];
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-8 sm:py-10">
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
        <ErrorBoundary
          onError={(error) => reportError(error)}
          fallback={({ error, reset }) => (
            <div role="alert" className="grid gap-3 rounded-lg border border-danger/40 bg-danger-surface p-5 text-sm">
              <p className="font-medium text-danger">No se pudo mostrar la sección</p>
              <p className="break-words text-foreground">{error.message}</p>
              <div>
                <Button variant="outline" onClick={reset}>
                  Reintentar
                </Button>
              </div>
            </div>
          )}
        >
          <Suspense fallback={<SectionSkeleton />}>
            <View />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}
