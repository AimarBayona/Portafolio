import { useEffect, useRef, useState } from "react";
import { Popover } from "./features/components/popover/Popover";
import { useHost } from "./host/context";
import { Breadcrumbs } from "./lab/Breadcrumbs";
import { Icon } from "./lab/icons";
import { LabNav } from "./lab/LabNav";
import { HOME_SECTION, LAB, pathOf, resolve, trailOf, type Resolved } from "./lab/manifest";
import { isMalformed, useHashPath } from "./lab/router";
import { SearchDialog } from "./lab/SearchDialog";
import { AreaView, DemoView, HomeView, NotFoundView } from "./lab/views";

const toolBtn =
  "inline-flex min-h-10 items-center gap-2 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

function titleOf(r: Resolved) {
  switch (r.kind) {
    case "home":
      return LAB.name;
    case "area":
      return r.area.label;
    case "demo":
      return r.demo.title;
    case "not-found":
      return "Ruta no encontrada";
  }
}

const isTyping = (el: Element | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

function HelpMenu({ onSearch }: { onSearch: () => void }) {
  return (
    <Popover.Root align="end">
      <Popover.Trigger>
        <Icon name="help" size={16} />
        <span className="hidden sm:inline">Ayuda</span>
      </Popover.Trigger>
      <Popover.Content label="Ayuda">
        <div className="grid gap-3">
          <p className="pf-eyebrow">Orientación</p>
          <ul className="grid gap-1.5 text-sm">
            <li>
              <a href="#/" className="flex items-center gap-2 hover:underline">
                <Icon name="map" size={16} /> Mapa del laboratorio y cómo leer una demo
              </a>
            </li>
            <li>
              <button type="button" onClick={onSearch} className="flex items-center gap-2 hover:underline">
                <Icon name="search" size={16} /> Buscar demos y conceptos
              </button>
            </li>
          </ul>
          <p className="pf-eyebrow flex items-center gap-1.5">
            <Icon name="keyboard" size={14} /> Atajos
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt>
              <kbd className="font-mono text-xs">Ctrl/⌘ K</kbd>
            </dt>
            <dd className="text-muted-foreground">Buscar</dd>
            <dt>
              <kbd className="font-mono text-xs">/</kbd>
            </dt>
            <dd className="text-muted-foreground">Buscar (fuera de un campo)</dd>
            <dt>
              <kbd className="font-mono text-xs">Alt ← / →</kbd>
            </dt>
            <dd className="text-muted-foreground">Ubicación anterior / siguiente</dd>
          </dl>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

/**
 * Shell del laboratorio. Es el mismo dentro del host y en su dominio: la navegación interna
 * es del frame (FRAME_READY.nav = "frame"); el host sólo pide ubicaciones y refleja las migas.
 */
export default function App() {
  const { embedded, reportRoute, reportInteraction, portfolioUrl } = useHost();
  const path = useHashPath();
  const current: Resolved = isMalformed(path) ? { kind: "not-found", path } : resolve(path);
  const canonical = pathOf(current);
  const [searchOpen, setSearchOpen] = useState(false);
  const mapRef = useRef<HTMLDialogElement>(null);
  // Última ubicación atendida: el efecto es idempotente (StrictMode lo ejecuta dos veces al montar).
  const handled = useRef<string | null>(null);

  // Ruta canónica (p. ej. `state/context-vs-store` → `state`) sin añadir entrada al historial.
  useEffect(() => {
    if (current.kind !== "not-found" && canonical !== path) {
      window.history.replaceState(window.history.state, "", canonical ? `#/${canonical}` : "#/");
    }
  }, [canonical, path, current.kind]);

  // Ubicación → host: sección de primer nivel, ruta canónica y migas (las mismas que se ven aquí).
  const section = current.kind === "area" || current.kind === "demo" ? current.area.id : HOME_SECTION;
  const notFound = current.kind === "not-found";
  const trailKey = JSON.stringify(notFound ? [] : trailOf(current));
  useEffect(() => {
    reportRoute(section, { path: notFound || canonical === "" ? section : canonical, trail: JSON.parse(trailKey) });
  }, [section, canonical, notFound, trailKey, reportRoute]);

  // Título del documento, scroll y foco en el encabezado de la nueva página.
  const title = titleOf(current);
  useEffect(() => {
    document.title = `${title} · ${LAB.short}`;
    mapRef.current?.close();
    const first = handled.current === null;
    if (handled.current === canonical) return;
    handled.current = canonical;
    if (first) return;
    window.scrollTo({ top: 0 });
    // Sólo si el visitante está dentro del laboratorio: una navegación pedida por el host no le roba el foco.
    if (document.hasFocus()) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-page-title]")?.focus({ preventScroll: true }));
    }
  }, [canonical, title]);

  // Atajos: Ctrl/⌘ K y «/» abren la búsqueda.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const combo = (e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey);
      if (combo || (e.key === "/" && !isTyping(document.activeElement))) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openSearch = () => setSearchOpen(true);

  return (
    <div className="lab-shell min-h-dvh">
      <button
        type="button"
        className="pf-sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
        onClick={() => document.querySelector<HTMLElement>("[data-page-title]")?.focus()}
      >
        Saltar al contenido
      </button>

      <header className="lab-topbar sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
          <button type="button" className={`${toolBtn} md:hidden`} onClick={() => mapRef.current?.showModal()} aria-haspopup="dialog">
            <Icon name="menu" />
            <span className="pf-sr-only sm:not-sr-only">Mapa</span>
          </button>
          <a href="#/" className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2">
            <span className="grid size-8 place-items-center rounded-md bg-[var(--color-brand)] text-[var(--color-brand-contrast,#0b1320)]">
              <Icon name="atom" size={18} />
            </span>
            <span className="hidden text-sm font-semibold leading-tight text-foreground md:block">
              {LAB.name}
              <span className="block font-mono text-[0.625rem] font-normal uppercase tracking-[0.08em] text-subtle-foreground">React Lab</span>
            </span>
            <span className="pf-sr-only md:hidden">{LAB.name}: inicio</span>
          </a>
          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border xl:block" />
          <Breadcrumbs current={current} className="hidden flex-1 xl:block" />
          <div className="ml-auto flex items-center gap-1">
            <button type="button" className={`${toolBtn} border border-border`} onClick={openSearch} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /">
              <Icon name="search" size={16} />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden rounded border border-border px-1 font-mono text-[0.625rem] md:inline">Ctrl K</kbd>
            </button>
            <HelpMenu onSearch={openSearch} />
            {!embedded && portfolioUrl ? (
              <a href={`${portfolioUrl}/lab/react`} className={toolBtn}>
                <Icon name="external" size={16} />
                <span className="hidden sm:inline">Portafolio</span>
              </a>
            ) : null}
          </div>
        </div>
        <Breadcrumbs current={current} className="border-t border-border px-3 py-2 sm:px-5 xl:hidden" />
      </header>

      <div className="md:grid md:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="lab-sidebar hidden border-r border-border md:block">
          <div className="sticky top-[5.875rem] max-h-[calc(100dvh-5.875rem)] overflow-y-auto px-2 py-5 xl:top-14 xl:max-h-[calc(100dvh-3.5rem)] xl:px-3">
            <LabNav current={current} />
          </div>
        </aside>
        <main id="lab-main" className="min-w-0 px-3 py-6 sm:px-6 sm:py-8 xl:px-10">
          <div key={canonical} className="pf-enter mx-auto max-w-6xl">
            {current.kind === "home" ? <HomeView /> : null}
            {current.kind === "area" ? <AreaView area={current.area} /> : null}
            {current.kind === "demo" ? <DemoView area={current.area} demo={current.demo} /> : null}
            {current.kind === "not-found" ? <NotFoundView path={current.path} onSearch={openSearch} /> : null}
          </div>
        </main>
      </div>

      <dialog
        ref={mapRef}
        aria-label="Mapa del laboratorio"
        onClick={(e) => e.target === mapRef.current && mapRef.current?.close()}
        className="lab-drawer m-0 h-dvh max-h-dvh w-[min(20rem,88vw)] border-r border-border bg-background p-0 text-foreground"
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <span className="text-sm font-semibold">{LAB.short}</span>
          <button type="button" className={toolBtn} onClick={() => mapRef.current?.close()}>
            <Icon name="close" />
            <span className="pf-sr-only">Cerrar mapa</span>
          </button>
        </div>
        <div className="overflow-y-auto px-3 py-4">
          <LabNav current={current} onNavigate={() => mapRef.current?.close()} />
        </div>
      </dialog>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} onSearch={(q, n) => reportInteraction("lab-search", `${q} (${n})`)} />
    </div>
  );
}
