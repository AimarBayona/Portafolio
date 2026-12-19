import { Suspense, type ReactNode } from "react";
import { useHost } from "../host/context";
import { ErrorBoundary } from "../shared/errors/ErrorBoundary";
import { Icon, type IconName } from "./icons";
import { AREAS, demoPath, GROUPS, LAB, neighbours, SEQUENCE, type Area, type Demo } from "./manifest";
import { engine, useOnboardingPrefs, useOnboardingState } from "./onboarding/store";
import { hrefFor, navigate } from "./router";
import { search } from "./search";
import { INTRO_TOUR, LAB_TOURS } from "./tours";

function Concepts({ items, label = "Conceptos" }: { items: readonly string[]; label?: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {items.map((c) => (
        <li key={c} className="lab-chip">
          {c}
        </li>
      ))}
    </ul>
  );
}

/** Encabezado de página: el h1 recibe el foco al navegar (lo anuncian los lectores de pantalla). */
function PageTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h1 data-page-title tabIndex={-1} className={`font-semibold leading-[1.1] tracking-tight text-foreground outline-none ${className}`}>
      {children}
    </h1>
  );
}

/** Recorrido contextual del área (si existe y el visitante no lo ha desactivado). */
function AreaTourButton({ areaId }: { areaId: string }) {
  const prefs = useOnboardingPrefs();
  const state = useOnboardingState();
  const tour = LAB_TOURS.find((t) => t.context === areaId);
  if (!tour || !prefs.contextual) return null;
  const shown = engine.tour(tour.id) ?? tour;
  const paused = state.paused[tour.id];
  const done = state.completed.includes(tour.id);
  return (
    <button
      type="button"
      className="lab-btn"
      data-testid="area-tour"
      disabled={!shown.steps.length}
      onClick={() => (paused !== undefined ? engine.resume(tour.id) : engine.restart(tour.id))}
    >
      <Icon name="route" size={15} />
      {paused !== undefined ? `Continuar recorrido (paso ${paused + 1})` : done ? "Repetir el recorrido" : "Recorrido guiado"}
      <span className="text-subtle-foreground">· {shown.steps.length} pasos</span>
    </button>
  );
}

const NOTE_ICON: Record<NonNullable<Area["note"]>["kind"], IconName> = { measured: "gauge", simulated: "spark", host: "exchange" };
const NOTE_LABEL: Record<NonNullable<Area["note"]>["kind"], string> = { measured: "Medido", simulated: "Simulado", host: "Requiere el portafolio" };

function AreaNote({ area }: { area: Area }) {
  const { embedded, connected } = useHost();
  if (!area.note) return null;
  return (
    <p className="lab-note" data-note={area.note.kind}>
      <Icon name={NOTE_ICON[area.note.kind]} size={16} className="mt-0.5 text-[var(--color-brand-ink)]" />
      <span>
        <span className="font-medium text-foreground">{NOTE_LABEL[area.note.kind]}. </span>
        {area.note.text}
        {area.note.kind === "host" ? <span className="text-foreground"> Ahora: {embedded ? (connected ? "conectado al portafolio." : "conectando con el portafolio…") : "abierto fuera del portafolio."}</span> : null}
      </span>
    </p>
  );
}

/* ───────────────────────────── Inicio ───────────────────────────── */

const CONCEPT_COUNT = new Set(SEQUENCE.flatMap((s) => s.demo.concepts.map((c) => c.toLowerCase()))).size;

const ANATOMY: { n: string; label: string; text: string; area: string }[] = [
  { n: "01", label: "Demo", text: "Se manipula: props, controles y escenarios reales.", area: "1 / 1 / 2 / 2" },
  { n: "02", label: "Estado en vivo", text: "Props, eventos, renders y mediciones.", area: "1 / 2 / 2 / 3" },
  { n: "03", label: "Decisión", text: "Problema, solución elegida y costes.", area: "2 / 1 / 3 / 3" },
  { n: "04", label: "Código fuente", text: "El archivo que se ejecuta, no un extracto.", area: "3 / 1 / 4 / 3" },
];

export function HomeView({ onSearch }: { onSearch: () => void }) {
  const start = SEQUENCE[0]!;
  const state = useOnboardingState();
  const intro = engine.tour(INTRO_TOUR);
  const pausedIntro = state.paused[INTRO_TOUR];
  return (
    <div className="grid gap-12">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
        <div className="grid gap-5">
          <p className="flex flex-wrap items-center gap-2">
            <span className="lab-chip lab-chip-brand">
              <Icon name="atom" size={12} /> React Lab
            </span>
            <span className="lab-eyebrow">{LAB.stack}</span>
          </p>
          <PageTitle className="text-[2.25rem] sm:text-5xl">{LAB.name}</PageTitle>
          <p className="max-w-xl text-base text-muted-foreground">
            Un banco de trabajo para ingeniería de componentes. Cada demo resuelve un problema concreto (composición, estado, rendimiento o resiliencia), se
            manipula en vivo y enseña su estado interno, la decisión técnica y el código que la ejecuta.
          </p>
          <div className="flex flex-wrap gap-2" data-tour="start-here">
            <a href={hrefFor(demoPath(start.area, start.demo))} className="lab-btn lab-btn-primary min-h-11 px-4 text-sm">
              Empezar por la primera demo <Icon name="arrowRight" size={16} />
            </a>
            {intro ? (
              <button type="button" className="lab-btn min-h-11 px-4 text-sm" onClick={() => (pausedIntro !== undefined ? engine.resume(INTRO_TOUR) : engine.restart(INTRO_TOUR))}>
                <Icon name="compass" size={16} />
                {pausedIntro !== undefined ? `Continuar el recorrido (paso ${pausedIntro + 1})` : `Recorrido de ${intro.minutes} min`}
              </button>
            ) : null}
            <button type="button" className="lab-command min-h-11 sm:min-w-56" onClick={onSearch}>
              <Icon name="search" size={16} />
              <span className="flex-1 text-left">Buscar una API o concepto</span>
              <kbd className="lab-kbd">/</kbd>
            </button>
          </div>
          <dl className="mt-2 grid max-w-lg grid-cols-4 gap-px overflow-hidden rounded-[var(--radius-sm)] border border-border bg-border">
            {[
              [SEQUENCE.length, "demos"],
              [AREAS.length, "áreas"],
              [GROUPS.length, "grupos"],
              [CONCEPT_COUNT, "conceptos"],
            ].map(([value, label]) => (
              <div key={label} className="grid gap-0.5 bg-background px-3 py-2">
                <dt className="order-2 text-xs text-muted-foreground">{label}</dt>
                <dd className="order-1 font-mono text-lg font-semibold text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <figure data-tour="anatomy" className="lab-card grid gap-3 p-4 sm:p-5">
          <figcaption className="flex items-center justify-between gap-2">
            <span className="lab-eyebrow">Anatomía de una demo</span>
            <span className="lab-chip">igual en todas</span>
          </figcaption>
          <ol className="lab-anatomy" aria-label="Partes de cada demo">
            {ANATOMY.map((a) => (
              <li key={a.n} style={{ gridArea: a.area }} className={a.n === "01" ? "min-h-28 border-[color-mix(in_srgb,var(--color-brand)_45%,var(--color-border))]" : ""}>
                <span className="n">{a.n}</span>
                <span className="text-sm font-medium text-foreground">{a.label}</span>
                <span className="text-xs text-muted-foreground">{a.text}</span>
              </li>
            ))}
          </ol>
        </figure>
      </section>

      <section aria-labelledby="map-title" className="grid gap-5" data-tour="home-map">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="map-title" className="text-xl font-semibold text-foreground">
            Mapa del laboratorio
          </h2>
          <p className="text-sm text-muted-foreground">Grupo → área → demo. Cada tarjeta lleva a su área; cada línea, a su demo.</p>
        </div>
        <div className="grid gap-8">
          {GROUPS.map((group, g) => (
            <div key={group.label} className="grid gap-3">
              <p className="flex items-center gap-3">
                <span className="lab-eyebrow">
                  {String(g + 1).padStart(2, "0")} · {group.label}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {group.areas.map((area) => (
                  <article key={area.id} className="lab-card grid content-start gap-3 p-4">
                    <a href={hrefFor(area.id)} className="group flex items-start gap-3 rounded-[var(--radius-sm)] focus-visible:outline-2">
                      <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--lab-brand-soft)] text-[var(--color-brand-ink)]">
                        <Icon name={area.icon} />
                      </span>
                      <span className="grid min-w-0 gap-0.5">
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          {area.label}
                          <Icon name="arrowRight" size={14} className="text-subtle-foreground transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="text-sm text-muted-foreground">{area.title}</span>
                      </span>
                    </a>
                    <ul className="grid gap-0.5 border-t border-border pt-2">
                      {area.demos.map((demo) => (
                        <li key={demo.id}>
                          <a
                            href={hrefFor(demoPath(area, demo))}
                            className="flex min-h-9 items-center justify-between gap-2 rounded-[var(--radius-sm)] px-1 text-sm text-foreground hover:bg-surface-2 focus-visible:outline-2"
                          >
                            <span>{demo.title}</span>
                            <Icon name="chevronRight" size={14} className="text-subtle-foreground" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2" aria-label="Alcance de las demos">
        <p className="lab-note">
          <Icon name="gauge" size={16} className="mt-0.5 text-[var(--color-brand-ink)]" />
          <span>
            <span className="font-medium text-foreground">Medido frente a simulado. </span>
            Duraciones, commits y renders se miden en este navegador con <code>&lt;Profiler&gt;</code> y <code>performance.now()</code>. Las latencias de red
            y la validación remota son simuladas y se indican en cada área.
          </span>
        </p>
        <p className="lab-note">
          <Icon name="shield" size={16} className="mt-0.5 text-[var(--color-brand-ink)]" />
          <span>
            <span className="font-medium text-foreground">Alcance. </span>
            Demostración técnica propia, construida para este portafolio. No reproduce código de clientes ni datos reales.
          </span>
        </p>
      </section>
    </div>
  );
}

/* ───────────────────────────── Área con varias demos ───────────────────────────── */

function Related({ area }: { area: Area }) {
  const related = area.related.map((id) => AREAS.find((a) => a.id === id)).filter((a): a is Area => Boolean(a));
  if (!related.length) return null;
  return (
    <section aria-labelledby={`${area.id}-related`} className="grid gap-3">
      <h2 id={`${area.id}-related`} className="lab-eyebrow">
        Áreas relacionadas
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {related.map((r) => (
          <li key={r.id}>
            <a href={hrefFor(r.id)} className="lab-card flex items-center gap-3 p-3 text-sm focus-visible:outline-2">
              <Icon name={r.icon} className="text-[var(--color-brand-ink)]" />
              <span className="grid">
                <span className="font-medium text-foreground">{r.label}</span>
                <span className="text-muted-foreground">{r.title}</span>
              </span>
              <Icon name="arrowRight" size={16} className="ml-auto text-subtle-foreground" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AreaView({ area }: { area: Area }) {
  const concepts = [...new Set(area.demos.flatMap((d) => d.concepts))];
  return (
    <div className="grid gap-10">
      <header className="grid gap-5 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="grid gap-3">
          <p className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-[var(--radius-sm)] bg-[var(--lab-brand-soft)] text-[var(--color-brand-ink)]">
              <Icon name={area.icon} />
            </span>
            <span className="lab-eyebrow">
              {area.label} · {area.demos.length} demos · {concepts.length} conceptos
            </span>
          </p>
          <PageTitle className="text-3xl sm:text-4xl">{area.title}</PageTitle>
          <p className="max-w-3xl text-[0.9375rem] text-muted-foreground">{area.intro}</p>
          <AreaNote area={area} />
        </div>
        <div className="flex flex-wrap gap-2">
          <AreaTourButton areaId={area.id} />
          <a href={hrefFor(demoPath(area, area.demos[0]!))} className="lab-btn lab-btn-primary">
            Primera demo <Icon name="arrowRight" size={15} />
          </a>
        </div>
      </header>

      <ol className="relative grid gap-3" data-tour="area-demos" aria-label={`Demos de ${area.label}`}>
        <span aria-hidden="true" className="absolute bottom-6 left-[1.6rem] top-6 hidden w-px bg-border sm:block" />
        {area.demos.map((demo, i) => (
          <li key={demo.id} className="relative">
            <a
              href={hrefFor(demoPath(area, demo))}
              className="lab-card group grid gap-3 p-4 focus-visible:outline-2 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
            >
              <span className="relative z-[1] grid size-9 place-items-center rounded-full border border-border bg-background font-mono text-xs text-muted-foreground group-hover:border-[var(--color-brand)] group-hover:text-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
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
    <div role="status" aria-label="Cargando demo" className="grid gap-5">
      <div className="pf-skeleton h-9 w-2/3" />
      <div className="pf-skeleton h-4 w-1/2" />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className="pf-skeleton h-80" />
        <div className="pf-skeleton h-80" />
      </div>
      <span className="pf-sr-only">Cargando demo…</span>
    </div>
  );
}

export function DemoView({ area, demo }: { area: Area; demo: Demo }) {
  const { reportError } = useHost();
  const { prev, next, index, total } = neighbours(area, demo);
  const View = demo.component;
  const inArea = area.demos.findIndex((d) => d.id === demo.id);
  return (
    <div className="grid gap-10">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <a href={hrefFor(area.id)} className="lab-chip hover:text-foreground focus-visible:outline-2">
            <Icon name={area.icon} size={12} /> {area.label}
          </a>
          <span className="lab-eyebrow">
            {area.demos.length > 1 ? `demo ${inArea + 1} de ${area.demos.length} del área · ` : ""}
            {index + 1}/{total} del laboratorio
          </span>
          <span className="ml-auto">
            <AreaTourButton areaId={area.id} />
          </span>
        </div>
        <AreaNote area={area} />
        <ErrorBoundary
          onError={(error) => reportError(error)}
          fallback={({ error, reset }) => (
            <div role="alert" className="lab-card grid gap-3 border-danger/40 p-5 text-sm">
              <p className="flex items-center gap-2 font-medium text-danger">
                <Icon name="shield" size={16} /> No se pudo mostrar la demo
              </p>
              <p className="break-words text-foreground">{error.message}</p>
              <p className="text-muted-foreground">El error se ha enviado al portafolio (si estás dentro) y no afecta al resto del laboratorio.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="lab-btn lab-btn-primary" onClick={reset}>
                  <Icon name="restart" size={14} /> Reintentar
                </button>
                <button type="button" className="lab-btn" onClick={() => navigate("")}>
                  Volver al mapa
                </button>
              </div>
            </div>
          )}
        >
          <Suspense fallback={<DemoFallback />}>
            <View />
          </Suspense>
        </ErrorBoundary>
      </div>

      <nav aria-label="Demo anterior y siguiente" data-tour="demo-pager" className="grid gap-2 border-t border-border pt-6 sm:grid-cols-2">
        {prev ? (
          <a href={hrefFor(demoPath(prev.area, prev.demo))} className="lab-card grid gap-0.5 p-3 focus-visible:outline-2">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Icon name="chevronLeft" size={14} /> Anterior · {prev.area.label}
            </span>
            <span className="text-sm font-medium text-foreground">{prev.demo.title}</span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a href={hrefFor(demoPath(next.area, next.demo))} className="lab-card grid gap-0.5 p-3 text-right focus-visible:outline-2">
            <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Siguiente · {next.area.label} <Icon name="chevronRight" size={14} />
            </span>
            <span className="text-sm font-medium text-foreground">{next.demo.title}</span>
          </a>
        ) : (
          <a href={hrefFor("")} className="lab-card grid gap-0.5 p-3 text-right focus-visible:outline-2">
            <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Fin del recorrido de lectura <Icon name="map" size={14} />
            </span>
            <span className="text-sm font-medium text-foreground">Volver al mapa del laboratorio</span>
          </a>
        )}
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
    <div className="grid max-w-2xl gap-6 py-6">
      <p className="font-mono text-sm text-subtle-foreground">404 · ruta del laboratorio</p>
      <PageTitle className="text-3xl">Esta ubicación no existe en el laboratorio</PageTitle>
      <p className="text-[0.9375rem] text-muted-foreground">
        La dirección <code className="break-all rounded bg-surface-2 px-1">#/{raw}</code> no corresponde a ningún área ni demo. Puede venir de un enlace antiguo o mal
        copiado.
      </p>
      {suggestions.length ? (
        <section aria-labelledby="nf-suggest" className="grid gap-2">
          <h2 id="nf-suggest" className="lab-eyebrow">
            Quizá buscabas
          </h2>
          <ul className="grid gap-2">
            {suggestions.map((s) => (
              <li key={s.path}>
                <a href={hrefFor(s.path)} className="lab-card flex items-center justify-between gap-2 p-3 text-sm focus-visible:outline-2">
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
        <button type="button" className="lab-btn lab-btn-primary" onClick={() => navigate("")}>
          <Icon name="map" size={16} /> Ir al mapa del laboratorio
        </button>
        <button type="button" className="lab-btn" onClick={onSearch}>
          <Icon name="search" size={16} /> Buscar
        </button>
      </div>
    </div>
  );
}
