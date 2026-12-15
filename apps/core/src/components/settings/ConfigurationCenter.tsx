"use client";

import {
  DEFAULT_PALETTE,
  DEFAULT_SETTINGS,
  diffSettings,
  PALETTE_META,
  PRESET_PALETTES,
  SETTINGS_SCHEMA,
  seedOf,
  settingAttr,
  SETTING_KEYS,
  type LayoutId,
  type PortfolioSettings,
  type SettingKey,
  type ThemePreference,
} from "@portfolio/contracts";
import { useEffect, useId, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { LAYOUT_STRATEGIES } from "@/config/layouts";
import { useTheme } from "@/components/theme/ThemeProvider";
import { DualPreview } from "./DualPreview";
import { useSettings } from "./SettingsProvider";

/** Etiquetas y descripción de cada valor admitido por el esquema (contracts/settings.ts). */
const LABELS: { [K in Exclude<SettingKey, "layout">]: { title: string; help?: string; options: Record<PortfolioSettings[K], string> } } = {
  width: { title: "Ancho del contenido", options: { contained: "Contenido (76 rem)", wide: "Amplio (96 rem)" } },
  nav: { title: "Navegación", options: { top: "Barra superior", sidebar: "Barra lateral", index: "Índice desplegable", floating: "Cápsula flotante" } },
  header: { title: "Cabecera", help: "Con navegación superior o índice.", options: { solid: "Sólida", capsule: "Cápsula", institutional: "Institucional" } },
  home: { title: "Portada", options: { sections: "Secciones", bento: "Bento", minimal: "Mínima", corporate: "Corporativa", immersive: "Capítulos" } },
  sidebar: { title: "Barra lateral", help: "Workspace o Personalizado con navegación lateral.", options: { fixed: "Expandida", collapsed: "Plegada (raíl)" } },
  aux: { title: "Panel auxiliar", help: "Panel contextual a la derecha (Workspace, ≥ 1280 px).", options: { on: "Visible", off: "Oculto" } },
  projects: { title: "Distribución de proyectos", options: { auto: "Según layout", list: "Lista", grid: "Rejilla" } },
  experience: { title: "Presentación de la experiencia", options: { auto: "Según layout", timeline: "Línea de tiempo completa", compact: "Compacta" } },
  font: { title: "Tipografía", options: { geist: "Geist", serif: "Serif del sistema", system: "Sans del sistema", mono: "Monoespaciada" } },
  density: { title: "Densidad", options: { compact: "Compacta", comfortable: "Cómoda", spacious: "Amplia" } },
  radius: { title: "Radio de componentes", options: { square: "Recto", soft: "Suave", round: "Redondeado" } },
  shadow: { title: "Sombras", options: { flat: "Sin sombra", soft: "Suaves", deep: "Marcadas" } },
  motion: { title: "Animaciones", options: { off: "Desactivadas", fast: "Rápidas", normal: "Normales", slow: "Lentas" } },
  effects: { title: "Efectos visuales", help: "Retícula, luz ambiental, foco bajo el puntero, desencriptado de títulos.", options: { none: "Ninguno", subtle: "Sutiles", full: "Completos" } },
  reduceMotion: { title: "Movimiento reducido", options: { system: "Según el sistema", always: "Siempre" } },
  contrast: { title: "Contraste", options: { standard: "Estándar (AA)", high: "Alto" } },
  textScale: { title: "Tamaño de texto", options: { "90": "90 %", "100": "100 %", "112": "112 %", "125": "125 %" } },
  focus: { title: "Indicador de foco", options: { standard: "Estándar", enhanced: "Reforzado" } },
  transitions: { title: "Transiciones de página y tema", options: { on: "Activadas", off: "Desactivadas" } },
  diagrams: { title: "Diagramas", options: { animated: "Animados", static: "Estáticos" } },
  inspect: { title: "Modo de inspección técnica", help: "Muestra el componente y el archivo de cada pieza marcada.", options: { off: "Desactivado", on: "Activado" } },
  reading: { title: "Modo lectura", help: "Sin decoración, interlineado amplio y líneas de ≤ 70 caracteres.", options: { off: "Desactivado", on: "Activado" } },
};

function Group({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-24 border-t border-border py-10">
      <div className="grid gap-6 lg:grid-cols-12">
        <header className="lg:col-span-3">
          <h2 id={`${id}-t`} className="text-xl font-semibold text-foreground">{title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        </header>
        <div className="grid min-w-0 gap-6 lg:col-span-9">{children}</div>
      </div>
    </section>
  );
}

/** Grupo de radios nativos (flechas para moverse, un único tabulador por grupo). */
function Choice<K extends Exclude<SettingKey, "layout">>({ k }: { k: K }) {
  const { settings, set } = useSettings();
  const name = useId();
  const meta = LABELS[k];
  const values = SETTINGS_SCHEMA[k].values as unknown as readonly PortfolioSettings[K][];
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-foreground">
        {meta.title}
        <span className="ml-2 hidden font-mono text-[0.6875rem] font-normal text-subtle-foreground sm:inline">data-{settingAttr(k)}</span>
      </legend>
      {meta.help ? <p className="mt-0.5 text-xs text-muted-foreground">{meta.help}</p> : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.map((v) => {
          const checked = settings[k] === v;
          const isDefault = DEFAULT_SETTINGS[k] === v;
          return (
            <label
              key={v}
              title={isDefault ? "Valor por defecto" : undefined}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                checked ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border text-foreground hover:border-border-strong hover:bg-surface-2"
              }`}
            >
              <input type="radio" className="sr-only" name={name} value={v} checked={checked} onChange={() => set(k, v)} />
              {(meta.options as Record<string, string>)[v]}
              {isDefault ? (
                <>
                  <span aria-hidden="true" className={`size-1.5 rounded-full ${checked ? "bg-inverse-foreground" : "bg-primary"}`} />
                  <span className="sr-only"> (por defecto)</span>
                </>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Miniatura del layout: rejilla 4×3 con las áreas que declara la estrategia. */
function Thumbnail({ areas }: { areas: readonly string[] }) {
  const names = [...new Set(areas.join(" ").split(/\s+/).filter((a) => a !== "."))];
  return (
    <span aria-hidden="true" className="grid h-20 w-full gap-1 rounded-sm bg-background p-1.5" style={{ gridTemplateAreas: areas.map((r) => `"${r}"`).join(" "), gridTemplateColumns: "repeat(4, 1fr)", gridTemplateRows: "repeat(3, 1fr)" }}>
      {names.map((n, i) => (
        <span key={n} className={`rounded-[2px] ${i === 0 ? "bg-primary/60" : "bg-border-strong/70"}`} style={{ gridArea: n }} />
      ))}
    </span>
  );
}

const NEW_LAYOUTS = new Set<LayoutId>(["terminal", "split", "custom"]);

/**
 * La estrategia activa pasa al primer lugar. El reordenamiento es visual (`order`): el orden
 * del DOM no cambia, así que las flechas del grupo de radios recorren siempre la misma
 * secuencia. Cada tarjeta lleva su `view-transition-name` y el cambio se envuelve en
 * `document.startViewTransition`, de modo que el navegador anima el desplazamiento (y el
 * cambio de composición de la página). Sin soporte, o con movimiento reducido o transiciones
 * desactivadas, el cambio es inmediato.
 */
function LayoutPicker() {
  const { settings, set } = useSettings();
  const name = useId();
  const choose = (id: LayoutId) => {
    const apply = () => flushSync(() => set("layout", id));
    const calm = settings.transitions === "off" || settings.reduceMotion === "always" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || typeof document.startViewTransition !== "function") return apply();
    document.startViewTransition(apply);
  };
  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">
        Estrategia de composición <span className="ml-2 hidden font-mono text-[0.6875rem] font-normal text-subtle-foreground sm:inline">data-layout</span>
      </legend>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
        {LAYOUT_STRATEGIES.map((l) => {
          const checked = settings.layout === l.id;
          return (
            <label
              key={l.id}
              title={l.summary}
              style={{ order: checked ? -1 : undefined, viewTransitionName: `layout-card-${l.id}` }}
              className={`flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-lg border p-2.5 transition-[border-color,background-color] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring sm:p-3 ${
                checked ? "border-foreground bg-surface-2" : "border-border bg-surface hover:border-border-strong"
              }`}
            >
              <input type="radio" className="sr-only" name={name} value={l.id} checked={checked} onChange={() => choose(l.id)} />
              <Thumbnail areas={l.thumbnail} />
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-xs text-subtle-foreground">{l.index}</span>
                <span className="truncate text-sm font-semibold text-foreground sm:text-base">{l.label}</span>
                {checked ? (
                  <span className="ml-auto shrink-0 rounded-full bg-primary px-2 py-0.5 text-[0.625rem] font-medium text-primary-foreground">Activo</span>
                ) : NEW_LAYOUTS.has(l.id) ? (
                  <span className="ml-auto hidden shrink-0 rounded-full border border-primary/50 px-2 py-0.5 text-[0.625rem] font-medium text-foreground sm:inline">Nuevo</span>
                ) : l.id === DEFAULT_SETTINGS.layout ? (
                  <span className="ml-auto hidden shrink-0 text-xs text-muted-foreground sm:inline">por defecto</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const MODES: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "system", label: "Sistema" },
];

function ThemeChoices() {
  const { preference, palette, setPreference, setPalette } = useTheme();
  const modeName = useId();
  const paletteName = useId();
  return (
    <>
      <fieldset>
        <legend className="text-sm font-medium text-foreground">
          Modo <span className="ml-2 hidden font-mono text-[0.6875rem] font-normal text-subtle-foreground sm:inline">data-theme · contrato THEME</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MODES.map((m) => (
            <label key={m.value} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${preference === m.value ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border hover:bg-surface-2"}`}>
              <input type="radio" className="sr-only" name={modeName} checked={preference === m.value} onChange={() => setPreference(m.value)} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-foreground">
          Paleta <span className="ml-2 hidden font-mono text-[0.6875rem] font-normal text-subtle-foreground sm:inline">data-palette</span>
        </legend>
        <p className="mt-0.5 text-xs text-muted-foreground">La paleta personalizada (tres colores con contraste AA garantizado) se edita desde el selector de tema de la cabecera.</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESET_PALETTES.map((p) => {
            const { base: a, ink: b, accent: c } = seedOf(p);
            return (
              <label key={p} className={`grid gap-2 rounded-md border p-2 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${palette === p ? "border-foreground bg-surface-2" : "border-border hover:bg-surface-2"}`}>
                <input type="radio" className="sr-only" name={paletteName} checked={palette === p} onChange={() => setPalette(p)} />
                <span aria-hidden="true" className="flex h-6 overflow-hidden rounded-sm ring-1 ring-border-strong">
                  <span style={{ width: "60%", background: a }} />
                  <span style={{ width: "30%", background: b }} />
                  <span style={{ width: "10%", background: c }} />
                </span>
                <span className="font-medium text-foreground">{PALETTE_META[p].name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

/**
 * Atributos reales de <html> (lo que el CSS y los microfrontends consumen), leídos del DOM con
 * un MutationObserver. Plegable y sólo desde md: en móvil no aporta al visitante.
 */
function LiveAttributes() {
  const [attrs, setAttrs] = useState<{ name: string; value: string; changed: boolean }[]>([]);
  useEffect(() => {
    const root = document.documentElement;
    const read = () =>
      setAttrs([
        ...["theme", "palette"].map((a) => ({ name: `data-${a}`, value: root.getAttribute(`data-${a}`) ?? "—", changed: false })),
        ...SETTING_KEYS.map((k) => {
          const value = root.getAttribute(`data-${settingAttr(k)}`) ?? "—";
          return { name: `data-${settingAttr(k)}`, value, changed: value !== DEFAULT_SETTINGS[k] };
        }),
      ]);
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true });
    return () => mo.disconnect();
  }, []);
  const changed = attrs.filter((a) => a.changed).length;
  return (
    <details className="group mt-10 hidden rounded-lg border border-border bg-surface md:block">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 text-sm text-foreground [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 3 5 5-5 5" />
        </svg>
        <span className="font-medium">Atributos aplicados en <code className="font-mono text-xs">&lt;html&gt;</code></span>
        <span className="ml-auto font-mono text-xs text-muted-foreground">
          {attrs.length} atributos · {changed} fuera del preset
        </span>
      </summary>
      <ul className="flex flex-wrap gap-1.5 border-t border-border p-4 font-mono text-xs">
        {attrs.map((a) => (
          <li key={a.name} className={`rounded-sm border px-2 py-1 ${a.changed ? "border-primary/50 bg-primary/10 text-foreground" : "border-border text-muted-foreground"}`}>
            {a.name}=<span className="text-foreground">&quot;{a.value}&quot;</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Restaurar el preset (configuración + modo + paleta) desde la barra de secciones. */
function ResetPreset() {
  const { settings, reset } = useSettings();
  const { preference, palette, setPreference, setPalette } = useTheme();
  const changed = Object.keys(diffSettings(settings)).length + (preference !== "system" ? 1 : 0) + (palette !== DEFAULT_PALETTE ? 1 : 0);
  const [done, setDone] = useState("");
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2 pl-2">
      <span className="hidden whitespace-nowrap text-xs text-muted-foreground sm:inline" aria-hidden="true">
        {changed === 0 ? "Preset por defecto" : `${changed} ${changed === 1 ? "cambio" : "cambios"}`}
      </span>
      <button
        type="button"
        disabled={changed === 0}
        onClick={() => {
          reset();
          setPreference("system");
          setPalette(DEFAULT_PALETTE);
          setDone(`Preset por defecto restaurado (${changed} ${changed === 1 ? "ajuste" : "ajustes"}).`);
        }}
        aria-label={changed === 0 ? "Restaurar preset por defecto (ya está aplicado)" : `Restaurar preset por defecto: ${changed} ${changed === 1 ? "ajuste distinto" : "ajustes distintos"}`}
        data-tip="Volver al preset por defecto"
        data-tip-align="end"
        className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-border-strong px-3 text-sm text-foreground hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5V5h2.5" />
        </svg>
        Restaurar
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {done}
      </span>
    </div>
  );
}

const SECTIONS = [
  { id: "vista-previa", label: "Vista previa" },
  { id: "composicion", label: "Composición" },
  { id: "apariencia", label: "Apariencia" },
  { id: "accesibilidad", label: "Accesibilidad" },
  { id: "experiencia", label: "Experiencia" },
];

/** Piezas del layout Personalizado: sólo se muestran cuando está elegido. */
function CustomComposer() {
  const { settings } = useSettings();
  if (settings.layout !== "custom") return null;
  return (
    <div className="pf-enter grid gap-6 rounded-lg border border-primary/40 bg-surface p-4 sm:grid-cols-2 sm:p-5">
      <p className="text-sm text-muted-foreground sm:col-span-2">
        <span className="font-medium text-foreground">Personalizado:</span> combina piezas de las otras estrategias. Cada cambio se aplica al instante y se ve en la vista previa.
      </p>
      <Choice k="nav" />
      <Choice k="header" />
      <div className="sm:col-span-2">
        <Choice k="home" />
      </div>
    </div>
  );
}

export function ConfigurationCenter() {
  return (
    <div className="grid gap-8">
      <div id="vista-previa" className="min-w-0 scroll-mt-24">
        <div className="hidden md:block">
          <DualPreview />
        </div>
        <p className="rounded-md border border-border bg-surface px-4 py-3 text-sm text-muted-foreground md:hidden">
          Cada cambio se aplica al instante a todo el sitio. La vista previa en dos portátiles está disponible desde tablet.
        </p>
      </div>
      <div className="min-w-0">
        <nav aria-label="Grupos de configuración" className="sticky top-16 z-[var(--z-raised)] -mx-1 mb-2 flex items-center bg-background/95 px-1 py-2 backdrop-blur">
          <ul className="flex min-w-0 gap-1 overflow-x-auto">
            {SECTIONS.map((s) => (
              <li key={s.id} className={s.id === "vista-previa" ? "hidden md:block" : undefined}>
                <a href={`#${s.id}`} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-3 text-sm text-muted-foreground hover:bg-surface-2 hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <ResetPreset />
        </nav>
        <Group
          id="composicion"
          title="Composición"
          description="Nueve estrategias sobre el mismo contenido, incluida una que compones tú. La elegida pasa al primer lugar; el punto marca el valor por defecto de cada opción."
        >
          <LayoutPicker />
          <CustomComposer />
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="width" />
            <Choice k="sidebar" />
            <Choice k="aux" />
            <Choice k="projects" />
            <Choice k="experience" />
          </div>
        </Group>
        <Group id="apariencia" title="Apariencia" description="Modo y paleta siguen el contrato THEME. Densidad, radios, sombras, tipografía y movimiento escalan los tokens compartidos y viajan a los cuatro microfrontends.">
          <ThemeChoices />
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="font" />
            <Choice k="density" />
            <Choice k="radius" />
            <Choice k="shadow" />
            <Choice k="motion" />
            <Choice k="effects" />
          </div>
        </Group>
        <Group id="accesibilidad" title="Accesibilidad" description="Complementan las preferencias del sistema operativo; nunca las anulan a la baja.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="reduceMotion" />
            <Choice k="contrast" />
            <Choice k="textScale" />
            <Choice k="focus" />
          </div>
        </Group>
        <Group id="experiencia" title="Experiencia" description="Cómo se presenta el contenido técnico.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="transitions" />
            <Choice k="diagrams" />
            <Choice k="inspect" />
            <Choice k="reading" />
          </div>
        </Group>
        <LiveAttributes />
      </div>
    </div>
  );
}
