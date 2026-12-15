"use client";

import {
  PALETTE_META,
  PRESET_PALETTES,
  SETTINGS_SCHEMA,
  seedOf,
  type PortfolioSettings,
  type SettingKey,
  type ThemePalette,
  type ThemePreference,
} from "@portfolio/contracts";
import { useEffect, useId, useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { LABELS } from "./labels";
import { useSettings } from "./SettingsProvider";
import { withViewTransition } from "./view-transition";

export const CUSTOMIZER_ID = "customizer";

/** Abre el panel (si no lo está) y, opcionalmente, lleva el foco a «Aleatorio». */
export function openCustomizer(focus = false) {
  const el = document.getElementById(CUSTOMIZER_ID);
  if (!el) return;
  if (!el.matches(":popover-open")) el.showPopover();
  if (focus) el.querySelector<HTMLButtonElement>("[data-customizer-first]")?.focus();
}

/** Claves de estructura: sólo tienen efecto con layout = custom, así que elegirlas lo activa. */
const STRUCTURE = ["nav", "header", "home", "width"] as const satisfies readonly SettingKey[];

type Snapshot = { settings: PortfolioSettings; preference: ThemePreference; palette: ThemePalette };

const pick = <T,>(values: readonly T[]): T => values[Math.floor(Math.random() * values.length)]!;

/**
 * Combinación aleatoria coherente. Nunca toca accesibilidad (contraste, tamaño de texto,
 * movimiento reducido, foco): son necesidades del visitante, no gustos. La portada de
 * capítulos sólo se combina con la cápsula flotante, que es la navegación pensada para ella.
 */
function rollSettings(current: PortfolioSettings): Partial<PortfolioSettings> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const home = pick(SETTINGS_SCHEMA.home.values);
    const nav = home === "immersive" ? "floating" : pick(SETTINGS_SCHEMA.nav.values);
    const patch: Partial<PortfolioSettings> = {
      layout: "custom",
      nav,
      home,
      header: pick(SETTINGS_SCHEMA.header.values),
      width: pick(SETTINGS_SCHEMA.width.values),
      font: pick(SETTINGS_SCHEMA.font.values),
      density: pick(SETTINGS_SCHEMA.density.values),
      radius: pick(SETTINGS_SCHEMA.radius.values),
      shadow: pick(SETTINGS_SCHEMA.shadow.values),
      motion: pick(["fast", "normal", "slow"] as const),
      effects: pick(["subtle", "full"] as const),
      ambient: pick(["gradient", "bubbles", "aurora"] as const),
      accent: pick(SETTINGS_SCHEMA.accent.values),
    };
    if (patch.nav !== current.nav || patch.home !== current.home || current.layout !== "custom") return patch;
  }
  return { layout: "custom" };
}

function Chips<K extends Exclude<SettingKey, "layout">>({ k, structural = false }: { k: K; structural?: boolean }) {
  const { settings, set, setMany } = useSettings();
  const name = useId();
  const meta = LABELS[k];
  const values = SETTINGS_SCHEMA[k].values as unknown as readonly PortfolioSettings[K][];
  const choose = (v: PortfolioSettings[K]) =>
    withViewTransition(() => (structural && settings.layout !== "custom" ? setMany({ layout: "custom", [k]: v }) : set(k, v)));
  return (
    <fieldset className="min-w-0">
      <legend className="text-xs font-medium text-muted-foreground">{meta.title}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {values.map((v) => {
          const checked = settings[k] === v;
          return (
            <label
              key={v}
              className={`relative inline-flex min-h-8 cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring ${
                checked ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border text-foreground hover:bg-surface-2"
              }`}
            >
              <input type="radio" className="sr-only" name={name} checked={checked} onChange={() => choose(v)} />
              {(meta.options as Record<string, string>)[v]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function ThemeChips() {
  const { preference, palette, setPreference, setPalette } = useTheme();
  const modeName = useId();
  const paletteName = useId();
  const modes: [ThemePreference, string][] = [
    ["light", "Claro"],
    ["dark", "Oscuro"],
    ["system", "Sistema"],
  ];
  return (
    <>
      <fieldset className="min-w-0">
        <legend className="text-xs font-medium text-muted-foreground">Modo</legend>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {modes.map(([value, label]) => (
            <label
              key={value}
              className={`relative inline-flex min-h-8 cursor-pointer items-center rounded-full border px-2.5 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${
                preference === value ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border text-foreground hover:bg-surface-2"
              }`}
            >
              <input type="radio" className="sr-only" name={modeName} checked={preference === value} onChange={() => setPreference(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="text-xs font-medium text-muted-foreground">Paleta</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {PRESET_PALETTES.map((p) => {
            const { base, ink, accent } = seedOf(p);
            return (
              <label
                key={p}
                data-tip={PALETTE_META[p].name}
                className={`relative grid size-8 cursor-pointer place-items-center rounded-full border-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring ${
                  palette === p ? "border-foreground" : "border-transparent hover:border-border-strong"
                }`}
              >
                <input type="radio" className="sr-only" name={paletteName} checked={palette === p} onChange={() => setPalette(p)} aria-label={PALETTE_META[p].name} />
                <span aria-hidden="true" className="size-6 rounded-full ring-1 ring-border-strong" style={{ background: `conic-gradient(${base} 0 216deg, ${ink} 216deg 324deg, ${accent} 324deg 360deg)` }} />
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-border px-4 py-3.5">
      <h3 className="eyebrow !text-[0.625rem]">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Personalizador: panel flotante no modal (Popover API, `popover="manual"`) montado en el
 * layout raíz, así sigue abierto al navegar y el visitante ve el sitio real detrás mientras
 * compone. Cada cambio se aplica al instante; «Aleatorio» compone una combinación coherente
 * y «Deshacer» vuelve a la anterior. Esc lo cierra; el lanzador flotante lo reabre.
 */
export function Customizer() {
  const { settings, setMany } = useSettings();
  const { preference, palette, setPreference, setPalette } = useTheme();
  const [previous, setPrevious] = useState<Snapshot | null>(null);
  const [open, setOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const onToggle = (e: Event) => setOpen((e as ToggleEvent).newState === "open");
    el.addEventListener("toggle", onToggle);
    return () => el.removeEventListener("toggle", onToggle);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) panel.current?.hidePopover();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => panel.current?.hidePopover();

  const randomize = () => {
    setPrevious({ settings, preference, palette });
    const patch = rollSettings(settings);
    const mode = pick(["light", "dark"] as const);
    const pal = pick(PRESET_PALETTES);
    withViewTransition(() => {
      setMany(patch);
      setPreference(mode);
      setPalette(pal);
    });
    setAnnounce(
      `Nueva combinación: navegación ${LABELS.nav.options[patch.nav ?? settings.nav].toLowerCase()}, portada ${LABELS.home.options[patch.home ?? settings.home].toLowerCase()}, paleta ${PALETTE_META[pal].name}, modo ${mode === "dark" ? "oscuro" : "claro"}.`,
    );
  };

  const undo = () => {
    if (!previous) return;
    withViewTransition(() => {
      setMany(previous.settings);
      setPreference(previous.preference);
      setPalette(previous.palette);
    });
    setPrevious(null);
    setAnnounce("Combinación anterior restaurada.");
  };

  return (
    <>
      <div
        ref={panel}
        id={CUSTOMIZER_ID}
        popover="manual"
        role="dialog"
        aria-labelledby={titleId}
        className="customizer no-print overflow-clip rounded-lg border border-border-strong bg-surface p-0 text-foreground shadow-lg"
        data-component="Customizer · components/settings/Customizer.tsx"
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex items-center gap-2 px-4 pb-3 pt-3.5">
            <span aria-hidden="true" className="customizer-mark grid size-7 shrink-0 place-items-center rounded-full text-primary-foreground">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                <path d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6Z" />
              </svg>
            </span>
            <h2 id={titleId} className="text-sm font-semibold">
              Personalizar
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar personalizador"
              data-tip="Cerrar (Esc)"
              data-tip-align="end"
              className="ml-auto grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </header>
          <div className="flex gap-2 px-4 pb-3.5">
            <button
              type="button"
              data-customizer-first=""
              onClick={randomize}
              className="btn-shine customizer-roll inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-primary-foreground"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="customizer-dice size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
                <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
                <circle cx="5.75" cy="5.75" r="0.9" fill="currentColor" stroke="none" />
                <circle cx="10.25" cy="10.25" r="0.9" fill="currentColor" stroke="none" />
                <circle cx="8" cy="8" r="0.9" fill="currentColor" stroke="none" />
              </svg>
              Aleatorio
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={!previous}
              aria-label="Deshacer la última combinación aleatoria"
              data-tip="Deshacer"
              data-tip-align="end"
              className="grid size-10 place-items-center rounded-full border border-border-strong text-foreground hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h7a3.5 3.5 0 0 1 0 7H6M3 6l3-3M3 6l3 3" />
              </svg>
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {announce}
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <Section title="Estructura">
              {STRUCTURE.map((k) => (
                <Chips key={k} k={k} structural />
              ))}
            </Section>
            <Section title="Estilo">
              <ThemeChips />
              <Chips k="font" />
              <Chips k="radius" />
              <Chips k="density" />
              <Chips k="shadow" />
            </Section>
            <Section title="Movimiento">
              <Chips k="motion" />
              <Chips k="transitions" />
            </Section>
            <Section title="Efectos">
              <Chips k="ambient" />
              <Chips k="accent" />
              <Chips k="effects" />
            </Section>
            <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              «Aleatorio» nunca cambia las opciones de accesibilidad. Todo se guarda en este navegador y se restaura desde Configuración.
            </p>
          </div>
          {/* Pie fijo (fuera del área desplazable): cerrar siempre está a la vista. */}
          <footer className="flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-2.5">
            <span className="text-xs text-muted-foreground">
              <kbd className="rounded-sm border border-border px-1 font-mono text-[0.625rem]">Esc</kbd> también cierra
            </span>
            <button type="button" onClick={close} className="inline-flex min-h-9 items-center rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
              Listo
            </button>
          </footer>
        </div>
      </div>
      {settings.layout === "custom" && !open ? (
        <button
          type="button"
          popoverTarget={CUSTOMIZER_ID}
          aria-label="Personalizar: abrir el panel"
          data-tip="Personalizar"
          data-tip-pos="top"
          data-tip-align="end"
          className="customizer-launcher no-print inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-surface px-3 text-sm font-medium text-foreground shadow-lg hover:bg-surface-2 sm:px-4"
        >
          <span aria-hidden="true" className="customizer-mark grid size-6 place-items-center rounded-full text-primary-foreground">
            <svg viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6Z" />
            </svg>
          </span>
          <span className="hidden sm:inline">Personalizar</span>
        </button>
      ) : null}
    </>
  );
}
