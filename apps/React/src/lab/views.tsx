import { Suspense, type ReactNode } from "react";
import { useHost } from "../host/context";
import { ErrorBoundary } from "../shared/errors/ErrorBoundary";
import { Button } from "../shared/ui/Button";
import { Icon } from "./icons";
import { AREAS, demoPath, GROUPS, LAB, neighbours, SEQUENCE, type Area, type Demo } from "./manifest";
import { hrefFor, navigate } from "./router";
import { search } from "./search";

const chip = "rounded-full border border-border px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground";

function Concepts({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Conceptos">
      {items.map((c) => (
        <li key={c} className={chip}>
          {c}
        </li>
      ))}
    </ul>
  );
}

/** Encabezado de página: el h1 recibe el foco al navegar (lo anuncian los lectores de pantalla). */
function PageTitle({ eyebrow, children, icon }: { eyebrow: ReactNode; children: ReactNode; icon?: Area["icon"] }) {
  return (
    <header className="grid gap-2">
      <p className="pf-eyebrow flex items-center gap-2">
        {icon ? <Icon name={icon} size={16} className="text-[var(--color-brand-ink)]" /> : null}
        {eyebrow}
      </p>
      <h1 data-page-title tabIndex={-1} className="text-2xl font-semibold leading-tight text-foreground outline-none sm:text-3xl">
        {children}
      </h1>
    </header>
  );
}

/* ───────────────────────────── Inicio: mapa del laboratorio ───────────────────────────── */

const ANATOMY = [
  { label: "Demo", text: "Se manipula: controles, props y escenarios." },
  { label: "Estado en vivo", text: "Lo que ocurre dentro: props, eventos, renders o mediciones." },
  { label: "Decisión", text: "El problema, la solución elegida y sus costes." },
  { label: "Código fuente", text: "El archivo real que se está ejecutando, no un extracto." },
];

export function HomeView() {
  const start = SEQUENCE[0]!;
  return (
    <div className="grid gap-10">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
        <div className="grid gap-3">
          <PageTitle eyebrow={LAB.stack}>{LAB.name}</PageTitle>
          <p className="max-w-2xl text-[0.9375rem] text-muted-foreground">
            Laboratorio de ingeniería de componentes: cada demo resuelve un problema concreto de composición, estado, rendimiento o resiliencia, y
            muestra su estado interno y el código que la ejecuta. Usa el mapa lateral, la búsqueda o empieza por la primera demo.
          </p>
        </div>
        <a
          href={hrefFor(demoPath(start.area, start.demo))}
          className="group grid gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong focus-visible:outline-2"
        >
          <span className="pf-eyebrow">Empieza aquí</span>
          <span className="flex items-center justify-between gap-2 font-medium text-foreground">
            {start.demo.title}
            <Icon name="arrowRight" className="transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-sm text-muted-foreground">
            {SEQUENCE.length} demos en {AREAS.length} áreas, en orden de lectura.
          </span>
        </a>
      </div>

      <section aria-labelledby="anatomy-title" className="grid gap-3">
        <h2 id="anatomy-title" className="pf-eyebrow">
          Cómo leer cada demo
        </h2>
        <ol className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {ANATOMY.map((a, i) => (
            <li key={a.label} className="grid gap-1 bg-surface p-4">
              <span className="font-mono text-[0.6875rem] text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-medium text-foreground">{a.label}</span>
              <span className="text-sm text-muted-foreground">{a.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="map-title" className="grid gap-4">
        <h2 id="map-title" className="pf-eyebrow">
          Mapa del laboratorio
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {GROUPS.map((group) => (
            <div key={group.label} className="grid content-start gap-3">
              <p className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle-foreground">{group.label}</p>
              {group.areas.map((area) => (
                <article key={area.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4">
                  <a href={hrefFor(area.id)} className="group flex items-start gap-3 focus-visible:outline-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-[var(--color-brand-ink)]">
                      <Icon name={area.icon} />
                    </span>
                    <span className="grid gap-0.5">
                      <span className="font-medium text-foreground group-hover:underline">{area.label}</span>
                      <span className="text-sm text-muted-foreground">{area.title}</span>
                    </span>
                  </a>
                  <ul className="grid gap-1 border-t border-border pt-3">
                    {area.demos.map((demo) => (
                      <li key={demo.id}>
                        <a href={hrefFor(demoPath(area, demo))} className="flex items-center justify-between gap-2 rounded-sm text-sm text-foreground hover:underline focus-visible:outline-2">
                          <span>{demo.title}</span>
                          <Icon name="chevronRight" size={14} className="text-subtle-foreground" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
        <p className="text-foreground">
          <span className="pf-eyebrow block">Qué es medición y qué es simulación</span>
          Duraciones, commits y renders se miden en este navegador con <code>&lt;Profiler&gt;</code> y <code>performance.now()</code>. Las latencias de
          red y las validaciones remotas son simuladas y se indican como tales.
        </p>
        <p className="text-foreground">
          <span className="pf-eyebrow block">Alcance</span>
          Demostración técnica propia, construida para este portafolio. No reproduce código de clientes ni datos reales.
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────────── Área con varias demos ───────────────────────────── */

function Related({ area }: { area: Area }) {
  const related = area.related.map((id) => AREAS.find((a) => a.id === id)).filter((a): a is Area => Boolean(a));
  if (!related.length) return null;
  return (
    <section aria-labelledby={`${area.id}-related`} className="grid gap-3">
      <h2 id={`${area.id}-related`} className="pf-eyebrow">
        Relacionado
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {related.map((r) => (
          <li key={r.id}>
            <a href={hrefFor(r.id)} className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-surface-2 focus-visible:outline-2">
              <Icon name={r.icon} className="text-[var(--color-brand-ink)]" />
              <span className="grid">
                <span className="font-medium text-foreground">{r.label}</span>
                <span className="text-muted-foreground">{r.title}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AreaView({ area }: { area: Area }) {
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <PageTitle eyebrow={`${area.label} · ${area.demos.length} demos`} icon={area.icon}>
          {area.title}
        </PageTitle>
        <p className="max-w-3xl text-[0.9375rem] text-muted-foreground">{area.intro}</p>
      </div>
      <ol className="grid gap-3">
        {area.demos.map((demo, i) => (
          <li key={demo.id}>
            <a
              href={hrefFor(demoPath(area, demo))}
              className="group grid gap-3 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong focus-visible:outline-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-center"
            >
              <span className="font-mono text-sm text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span className="grid gap-2">
                <span className="font-medium text-foreground">{demo.title}</span>
                <span className="text-sm text-muted-foreground">{demo.summary}</span>
                <Concepts items={demo.concepts} />
              </span>
              <span className="hidden items-center gap-1 text-sm text-muted-foreground group-hover:text-foreground sm:flex">
                Abrir <Icon name="arrowRight" size={16} />
              </span>
            </a>
          </li>
        ))}
      </ol>
      <Related area={area} />
    </div>
  );
}

/* ───────────────────────────── Demo ───────────────────────────── */

function DemoFallback() {
  return (
    <div role="status" aria-label="Cargando demo" className="grid gap-4">
      <div className="pf-skeleton h-8 w-2/3" />
      <div className="pf-skeleton h-4 w-1/2" />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className="pf-skeleton h-72" />
        <div className="pf-skeleton h-72" />
      </div>
    </div>
  );
}

export function DemoView({ area, demo }: { area: Area; demo: Demo }) {
  const { reportError } = useHost();
  const { prev, next, index, total } = neighbours(area, demo);
  const View = demo.component;
  return (
    <div className="grid gap-10">
      <div className="grid gap-4">
        <p className="pf-eyebrow flex flex-wrap items-center gap-x-2">
          <Icon name={area.icon} size={16} className="text-[var(--color-brand-ink)]" />
          {area.label}
          <span className="text-subtle-foreground">
            · demo {index + 1} de {total}
          </span>
        </p>
        <ErrorBoundary
          onError={(error) => reportError(error)}
          fallback={({ error, reset }) => (
            <div role="alert" className="grid gap-3 rounded-lg border border-danger/40 bg-danger-surface p-5 text-sm">
              <p className="font-medium text-danger">No se pudo mostrar la demo</p>
              <p className="break-words text-foreground">{error.message}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={reset}>
                  Reintentar
                </Button>
                <Button variant="outline" onClick={() => navigate("")}>
                  Volver al inicio
                </Button>
              </div>
            </div>
          )}
        >
          <Suspense fallback={<DemoFallback />}>
            <View />
          </Suspense>
        </ErrorBoundary>
      </div>

      <nav aria-label="Demo anterior y siguiente" className="grid gap-2 border-t border-border pt-6 sm:grid-cols-2">
        {prev ? (
          <a href={hrefFor(demoPath(prev.area, prev.demo))} className="grid gap-0.5 rounded-lg border border-border p-3 transition-colors hover:bg-surface-2 focus-visible:outline-2">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Icon name="chevronLeft" size={14} /> Anterior · {prev.area.label}
            </span>
            <span className="text-sm font-medium text-foreground">{prev.demo.title}</span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a href={hrefFor(demoPath(next.area, next.demo))} className="grid gap-0.5 rounded-lg border border-border p-3 text-right transition-colors hover:bg-surface-2 focus-visible:outline-2">
            <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Siguiente · {next.area.label} <Icon name="chevronRight" size={14} />
            </span>
            <span className="text-sm font-medium text-foreground">{next.demo.title}</span>
          </a>
        ) : null}
      </nav>
      <Related area={area} />
    </div>
  );
}

/* ───────────────────────────── Ruta inexistente ───────────────────────────── */

export function NotFoundView({ path, onSearch }: { path: string; onSearch: () => void }) {
  const raw = path.replace(/^!/, "");
  const guess = raw.split("/").filter(Boolean).at(-1)?.replace(/-/g, " ") ?? "";
  const suggestions = guess ? search(guess, 4) : [];
  return (
    <div className="grid max-w-2xl gap-6">
      <PageTitle eyebrow="Ruta no encontrada">Esta ubicación no existe en el laboratorio</PageTitle>
      <p className="text-[0.9375rem] text-muted-foreground">
        La dirección <code className="break-all">#/{raw}</code> no corresponde a ningún área ni demo. Puede venir de un enlace antiguo o mal copiado.
      </p>
      {suggestions.length ? (
        <section aria-labelledby="nf-suggest" className="grid gap-2">
          <h2 id="nf-suggest" className="pf-eyebrow">
            Quizá buscabas
          </h2>
          <ul className="grid gap-1">
            {suggestions.map((s) => (
              <li key={s.path}>
                <a href={hrefFor(s.path)} className="flex items-center justify-between gap-2 rounded-md border border-border p-3 text-sm hover:bg-surface-2 focus-visible:outline-2">
                  <span>
                    <span className="font-medium text-foreground">{s.title}</span>
                    <span className="text-muted-foreground"> · {s.area}</span>
                  </span>
                  <Icon name="arrowRight" size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => navigate("")}>
          <Icon name="map" size={16} /> Ir al mapa del laboratorio
        </Button>
        <Button variant="outline" onClick={onSearch}>
          <Icon name="search" size={16} /> Buscar
        </Button>
      </div>
    </div>
  );
}
