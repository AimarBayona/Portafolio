"use client";

import {
  PALETTE_META,
  PRESET_PALETTES,
  SETTINGS_SCHEMA,
  seedOf,
  settingAttr,
  SETTING_KEYS,
  type PortfolioSettings,
  type SettingKey,
  type ThemePreference,
} from "@portfolio/contracts";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { LAYOUT_STRATEGIES } from "@/config/layouts";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useSettings } from "./SettingsProvider";

/** Etiquetas y descripción de cada valor admitido por el esquema (contracts/settings.ts). */
const LABELS: { [K in Exclude<SettingKey, "layout">]: { title: string; help?: string; options: Record<PortfolioSettings[K], string> } } = {
  sidebar: { title: "Barra lateral", help: "Sólo en Sidebar Workspace.", options: { fixed: "Expandida", collapsed: "Plegada (raíl)" } },
  aux: { title: "Panel auxiliar", help: "Panel contextual a la derecha (Workspace, ≥ 1280 px).", options: { on: "Visible", off: "Oculto" } },
  projects: { title: "Distribución de proyectos", options: { auto: "Según layout", list: "Lista", grid: "Rejilla" } },
  experience: { title: "Presentación de la experiencia", options: { auto: "Según layout", timeline: "Línea de tiempo completa", compact: "Compacta" } },
  font: { title: "Tipografía", options: { geist: "Geist (por defecto)", serif: "Serif del sistema", system: "Sans del sistema", mono: "Monoespaciada" } },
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
        <span className="ml-2 font-mono text-[0.6875rem] font-normal text-subtle-foreground">data-{settingAttr(k)}</span>
      </legend>
      {meta.help ? <p className="mt-0.5 text-xs text-muted-foreground">{meta.help}</p> : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.map((v) => {
          const checked = settings[k] === v;
          return (
            <label
              key={v}
              className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                checked ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border text-foreground hover:border-border-strong hover:bg-surface-2"
              }`}
            >
              <input type="radio" className="sr-only" name={name} value={v} checked={checked} onChange={() => set(k, v)} />
              {(meta.options as Record<string, string>)[v]}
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

function LayoutPicker() {
  const { settings, set } = useSettings();
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">
        Estrategia de composición <span className="ml-2 font-mono text-[0.6875rem] font-normal text-subtle-foreground">data-layout</span>
      </legend>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {LAYOUT_STRATEGIES.map((l) => {
          const checked = settings.layout === l.id;
          return (
            <label
              key={l.id}
              className={`flex cursor-pointer flex-col gap-3 rounded-lg border p-3 transition-[border-color,background-color] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                checked ? "border-foreground bg-surface-2" : "border-border bg-surface hover:border-border-strong"
              }`}
            >
              <input type="radio" className="sr-only" name={name} value={l.id} checked={checked} onChange={() => set("layout", l.id)} />
              <Thumbnail areas={l.thumbnail} />
              <span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-xs text-subtle-foreground">{l.index}</span>
                  <span className="font-semibold text-foreground">{l.label}</span>
                  {checked ? <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[0.625rem] font-medium text-primary-foreground">Activo</span> : null}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{l.summary}</span>
              </span>
              <dl className="grid gap-1 border-t border-border pt-2 text-xs">
                {[
                  ["Navegación", l.navigation],
                  ["Columnas", l.columns],
                  ["Proyectos", l.projects],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-2">
                    <dt className="text-subtle-foreground">{k}</dt>
                    <dd className="font-mono text-muted-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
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
          Modo <span className="ml-2 font-mono text-[0.6875rem] font-normal text-subtle-foreground">data-theme · contrato THEME</span>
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
          Paleta <span className="ml-2 font-mono text-[0.6875rem] font-normal text-subtle-foreground">data-palette</span>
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

/** Atributos reales de <html>: lo que el CSS y los microfrontends consumen. */
function LiveAttributes() {
  const [attrs, setAttrs] = useState<[string, string][]>([]);
  useEffect(() => {
    const root = document.documentElement;
    const read = () =>
      setAttrs(
        ["theme", "palette", ...SETTING_KEYS.map(settingAttr)].map((a) => [`data-${a}`, root.getAttribute(`data-${a}`) ?? "—"] as [string, string]),
      );
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true });
    return () => mo.disconnect();
  }, []);
  return (
    <div className="rounded-lg border border-border bg-surface">
      <p className="eyebrow border-b border-border px-4 py-3">Estado aplicado en &lt;html&gt;</p>
      <dl tabIndex={0} aria-label="Atributos data-* aplicados en html" className="grid max-h-[26rem] overflow-y-auto p-2 font-mono text-xs sm:grid-cols-2">
        {attrs.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 rounded-sm px-2 py-1 odd:bg-surface-2/60">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">Se lee del DOM con un MutationObserver: refleja exactamente lo aplicado.</p>
    </div>
  );
}

function Persistence() {
  const { exportJson, importJson, shareUrl, reset } = useSettings();
  const { preference, palette, customSeed } = useTheme();
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const theme = { preference, palette, ...(palette === "custom" ? { custom: customSeed } : {}) };

  const download = () => {
    const blob = new Blob([exportJson(theme)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: "portfolio-settings.json" });
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, lines: ["Configuración exportada como portfolio-settings.json."] });
  };
  const copy = async (value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ ok: true, lines: [`${what} copiado al portapapeles.`] });
    } catch {
      setText(value);
      setFeedback({ ok: false, lines: ["El portapapeles no está disponible: el contenido queda en el área de texto."] });
    }
  };
  const runImport = (value: string) => {
    const r = importJson(value);
    setFeedback(r.ok ? { ok: true, lines: ["Configuración importada y guardada.", ...r.warnings] } : { ok: false, lines: r.errors });
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={download} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
          Exportar JSON
        </button>
        <button type="button" onClick={() => void copy(exportJson(theme), "JSON")} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2">
          Copiar JSON
        </button>
        <button type="button" onClick={() => void copy(shareUrl(), "Enlace")} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2">
          Copiar enlace compartible
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            setFeedback({ ok: true, lines: ["Valores iniciales restaurados (el modo y la paleta no cambian)."] });
          }}
          className="min-h-10 rounded-full border border-danger/50 px-4 text-sm text-danger hover:bg-danger-surface"
        >
          Restaurar valores iniciales
        </button>
      </div>
      <label className="grid gap-2 text-sm">
        <span className="font-medium text-foreground">Importar configuración (JSON)</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          spellCheck={false}
          placeholder='{ "v": 1, "settings": { "layout": "bento" } }'
          className="w-full rounded-md border border-border-strong bg-background p-3 font-mono text-xs text-foreground"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => runImport(text)} disabled={!text.trim()} className="min-h-10 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          Validar e importar
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2">
          Desde archivo…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 20_000) return setFeedback({ ok: false, lines: ["El archivo supera 20 kB: no es una configuración válida."] });
            const value = await f.text();
            setText(value);
            runImport(value);
            e.target.value = "";
          }}
        />
      </div>
      <div role="status" aria-live="polite">
        {feedback ? (
          <ul className={`grid gap-1 rounded-md border p-3 text-sm ${feedback.ok ? "border-success/40 bg-success-surface text-foreground" : "border-danger/40 bg-danger-surface text-foreground"}`}>
            {feedback.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Sólo se guardan preferencias visuales en localStorage (<code className="font-mono">portfolio-settings</code>, únicamente los campos que difieren del valor
        por defecto). La importación valida versión, campos y valores contra el esquema; cualquier campo desconocido invalida el documento.
      </p>
    </div>
  );
}

const SECTIONS = [
  { id: "composicion", label: "Composición" },
  { id: "apariencia", label: "Apariencia" },
  { id: "accesibilidad", label: "Accesibilidad" },
  { id: "experiencia", label: "Experiencia" },
  { id: "persistencia", label: "Persistencia" },
];

export function ConfigurationCenter() {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8 xl:col-span-9">
        <nav aria-label="Grupos de configuración" className="sticky top-16 z-[var(--z-raised)] -mx-1 mb-2 overflow-x-auto bg-background/95 px-1 py-2 backdrop-blur">
          <ul className="flex gap-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-3 text-sm text-muted-foreground hover:bg-surface-2 hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Group id="composicion" title="Composición" description="Seis estrategias que reorganizan navegación, columnas, hero y proyectos sobre el mismo contenido. El cambio es inmediato y no recarga la página.">
          <LayoutPicker />
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="sidebar" />
            <Choice k="aux" />
            <Choice k="projects" />
            <Choice k="experience" />
          </div>
        </Group>
        <Group id="apariencia" title="Apariencia" description="Modo y paleta siguen el contrato THEME existente. Densidad, radios, sombras, tipografía y movimiento escalan los tokens compartidos y viajan a los cuatro microfrontends.">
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
        <Group id="accesibilidad" title="Accesibilidad" description="Complementan las preferencias del sistema operativo; nunca las anulan a la baja (con reduce-motion del sistema no hay animación aunque aquí figure «Según el sistema»).">
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="reduceMotion" />
            <Choice k="contrast" />
            <Choice k="textScale" />
            <Choice k="focus" />
          </div>
          <p className="text-sm text-muted-foreground">
            Navegación por teclado: <kbd className="rounded-sm border border-border px-1 font-mono text-xs">Tab</kbd> recorre controles, las flechas cambian la opción dentro de cada grupo y el
            enlace «Saltar al contenido» aparece con el primer tabulador.
          </p>
        </Group>
        <Group id="experiencia" title="Experiencia" description="Cómo se presenta el contenido técnico.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Choice k="transitions" />
            <Choice k="diagrams" />
            <Choice k="inspect" />
            <Choice k="reading" />
          </div>
        </Group>
        <Group id="persistencia" title="Persistencia" description="Guardar, exportar, importar con validación, compartir por enlace y restaurar.">
          <Persistence />
        </Group>
      </div>
      <aside className="min-w-0 lg:col-span-4 xl:col-span-3">
        <div className="lg:sticky lg:top-20">
          <LiveAttributes />
        </div>
      </aside>
    </div>
  );
}
