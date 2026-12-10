import type { ReactNode } from "react";

/**
 * Diagramas construidos con HTML/CSS (no SVG de ancho fijo): se reorganizan en móvil en
 * lugar de encogerse hasta ser ilegibles. Mismos tokens que el resto del sistema.
 */

function Node({ title, sub, tone = "neutral", className = "" }: { title: string; sub?: string; tone?: "primary" | "neutral" | "muted"; className?: string }) {
  const tones = {
    primary: "border-primary-ink/40 bg-primary-soft",
    neutral: "border-border-strong bg-surface",
    muted: "border-border bg-surface-2",
  } as const;
  return (
    <div className={`rounded-md border px-3 py-2.5 text-center ${tones[tone]} ${className}`}>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {sub ? <p className="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

function Link({ label, vertical = false }: { label?: string; vertical?: boolean }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-2 text-muted-foreground ${vertical ? "flex-col py-1" : "flex-col py-1 md:flex-row md:px-1 md:py-0"}`}>
      <span className={`bg-primary-ink/50 ${vertical ? "h-5 w-px" : "h-5 w-px md:h-px md:w-6"}`} />
      {label ? <span className="font-mono text-[0.625rem] uppercase tracking-wider">{label}</span> : null}
    </div>
  );
}

function Figure({ caption, children, label }: { caption: string; children: ReactNode; label: string }) {
  return (
    <figure role="group" aria-label={label} className="rounded-lg border border-border bg-background p-4 sm:p-6">
      {children}
      <figcaption className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/** Form.io y Prismic orquestados por el frontend junto a servicios corporativos. */
export function PlatformsMap() {
  return (
    <Figure label="Mapa de plataformas: Form.io y Prismic integrados por el frontend" caption="Conceptual: piezas descritas en el CV y la carta, no la topología real del cliente.">
      <div className="grid items-center gap-1 md:grid-cols-[1fr_auto_1.2fr_auto_1fr]">
        <Node title="Form.io" sub="formularios gestionados" tone="muted" />
        <Link label="esquema" />
        <Node title="React · Next.js" sub="componentes · orquestación" tone="primary" />
        <Link label="contenido" />
        <Node title="Prismic" sub="contenido administrable" tone="muted" />
      </div>
      <div className="mx-auto grid max-w-sm justify-items-center">
        <Link vertical label="REST" />
        <Node title="Servicios y flujos de negocio" sub="corporativos" className="w-full" />
      </div>
    </Figure>
  );
}

/** Módulos funcionales sobre una estructura frontend común. */
export function ModulesMap({ sectors }: { sectors: string[] }) {
  // Sólo los nombres que figuran en el CV; su alcance interno no está documentado.
  const modules = ["Usuarios", "Permisos", "Trazabilidad", "Gestión de información"];
  return (
    <Figure label="Mapa de módulos de las plataformas sectoriales" caption="Módulos descritos en el CV. Los nombres de proyectos y clientes no están documentados.">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {modules.map((m) => (
          <Node key={m} title={m} />
        ))}
      </div>
      <div className="mt-2 rounded-md border border-primary-ink/40 bg-primary-soft px-4 py-3 text-center">
        <p className="text-sm font-semibold text-foreground">Estructura frontend escalable</p>
        <p className="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">React · Next.js · TypeScript · componentes reutilizables</p>
      </div>
      <ul aria-label="Sectores" className="mt-3 flex flex-wrap justify-center gap-2">
        {sectors.map((s) => (
          <li key={s} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            {s}
          </li>
        ))}
      </ul>
    </Figure>
  );
}

/** Capas del frontend: de los tokens al host, con su materialización en este repositorio. */
export function FrontendLayers() {
  const layers = [
    { name: "Host y orquestación", detail: "Next.js App Router · navegación, SEO, tema, contratos", path: "apps/core" },
    { name: "Aplicaciones", detail: "Microfrontends React · Angular · Vue · Svelte", path: "apps/*" },
    { name: "Features", detail: "Casos técnicos por dominio: formularios, releases, backlog…", path: "apps/*/src/features · demos" },
    { name: "Componentes", detail: "Botón, tarjeta, pestañas y caso técnico equivalentes en cada framework", path: "components/ui · lib/ui" },
    { name: "Contratos", detail: "Mensajes tipados, validación de esquema y cliente del frame", path: "packages/contracts" },
    { name: "Tokens", detail: "Color semántico, tipografía, espaciado, movimiento · 3 paletas × 2 modos", path: "packages/design-tokens" },
  ];
  return (
    <figure role="group" aria-label="Capas de la arquitectura frontend de este portafolio" className="overflow-hidden rounded-lg border border-border">
      <ol>
        {layers.map((l, i) => (
          <li
            key={l.name}
            className="group/layer grid gap-1 border-t border-border bg-surface px-4 py-3 transition-colors duration-150 first:border-t-0 hover:bg-surface-2 sm:grid-cols-[2rem_11rem_1fr] sm:items-baseline sm:gap-4"
          >
            <span className="font-mono text-xs text-subtle-foreground">{String(layers.length - i).padStart(2, "0")}</span>
            <span className="font-semibold text-foreground">{l.name}</span>
            <span className="text-sm text-muted-foreground">
              {l.detail}
              <span className="mt-0.5 block font-mono text-[0.6875rem] text-subtle-foreground group-hover/layer:text-primary-ink">{l.path}</span>
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="border-t border-border bg-background px-4 py-2.5 text-xs text-muted-foreground">
        Cada capa sólo depende de las inferiores. Los tokens y contratos no conocen ningún framework.
      </figcaption>
    </figure>
  );
}
