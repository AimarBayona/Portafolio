"use client";

import { PALETTE_META, THEME_PALETTES, type ThemePalette, type ThemePreference } from "@portfolio/contracts";
import { useId } from "react";
import { useTheme } from "./ThemeProvider";

const MODES: { value: ThemePreference; label: string; short: string; icon: string }[] = [
  { value: "light", label: "Tema claro", short: "Claro", icon: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" },
  { value: "system", label: "Tema del sistema", short: "Sistema", icon: "M4 5h16v11H4zM9 20h6m-3-4v4" },
  { value: "dark", label: "Tema oscuro", short: "Oscuro", icon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" },
];

/** Muestra 60/30/10: las proporciones de la paleta son el propio indicador visual. */
function Swatch({ palette, className = "" }: { palette: ThemePalette; className?: string }) {
  const [dominant, structure, accent] = PALETTE_META[palette].swatch;
  return (
    <span aria-hidden="true" className={`flex overflow-hidden rounded-sm ring-1 ring-border-strong ${className}`}>
      <span className="h-full" style={{ width: "60%", background: dominant }} />
      <span className="h-full" style={{ width: "30%", background: structure }} />
      <span className="h-full" style={{ width: "10%", background: accent }} />
    </span>
  );
}

/**
 * Selector de tema (paleta × modo) accesible desde cualquier pantalla.
 * Popover API nativa: capa superior, descarte ligero, Escape y retorno del foco al botón
 * sin JavaScript propio. Radios nativos: flechas para moverse dentro de cada grupo.
 */
export function ThemeSwitcher() {
  const { preference, palette, setPreference, setPalette } = useTheme();
  const panelId = useId();
  const titleId = `${panelId}-t`;
  const meta = PALETTE_META[palette];
  const modeLabel = MODES.find((m) => m.value === preference)?.short.toLowerCase() ?? "";

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label={`Tema: ${meta.name}, modo ${modeLabel}. Cambiar tema`}
        title="Cambiar tema"
        className="group/theme grid size-11 place-items-center rounded-full border border-border bg-surface transition-[border-color,transform] duration-150 hover:border-border-strong active:scale-95"
      >
        <span aria-hidden="true" className="relative size-5 overflow-hidden rounded-full ring-1 ring-border-strong transition-transform duration-300 ease-emphasized group-hover/theme:rotate-90">
          <span className="absolute inset-0" style={{ background: `conic-gradient(${meta.swatch[0]} 0 216deg, ${meta.swatch[1]} 216deg 324deg, ${meta.swatch[2]} 324deg 360deg)` }} />
        </span>
      </button>

      <div
        id={panelId}
        popover="auto"
        role="dialog"
        aria-labelledby={titleId}
        className="theme-popover m-0 w-[min(22rem,calc(100vw-1.5rem))] rounded-lg border border-border bg-surface p-0 text-foreground shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p id={titleId} className="eyebrow">Tema visual</p>
          <button
            type="button"
            popoverTarget={panelId}
            popoverTargetAction="hide"
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground"
            aria-label="Cerrar selector de tema"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
              <path d="M3 3l10 10M13 3 3 13" />
            </svg>
          </button>
        </div>

        <fieldset className="grid gap-1.5 p-3">
          <legend className="sr-only">Paleta</legend>
          {THEME_PALETTES.map((p) => {
            const m = PALETTE_META[p];
            const checked = palette === p;
            return (
              <label
                key={p}
                className={`group/opt relative flex cursor-pointer items-center gap-3 rounded-md border p-2.5 transition-[border-color,background-color] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                  checked ? "border-border-strong bg-surface-2" : "border-transparent hover:bg-surface-2"
                }`}
              >
                <input type="radio" name={`${panelId}-palette`} value={p} checked={checked} onChange={() => setPalette(p)} className="sr-only" />
                <Swatch palette={p} className="h-9 w-12 shrink-0 transition-transform duration-200 ease-emphasized group-hover/opt:scale-105" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono text-[0.6875rem] text-subtle-foreground">{m.index}</span>
                    <span className="text-sm font-semibold">{m.name}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{m.description}</span>
                </span>
                <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full border transition-colors ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border-strong"}`}>
                  {checked ? (
                    <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2.5 6.2 5 8.5l4.5-5" />
                    </svg>
                  ) : null}
                </span>
              </label>
            );
          })}
        </fieldset>

        <fieldset className="border-t border-border p-3">
          <legend className="sr-only">Modo</legend>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-border bg-background p-1">
            {MODES.map((opt) => {
              const checked = preference === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring ${
                    checked ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <input type="radio" name={`${panelId}-mode`} value={opt.value} checked={checked} onChange={() => setPreference(opt.value)} aria-label={opt.label} className="sr-only" />
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d={opt.icon} />
                  </svg>
                  <span aria-hidden="true">{opt.short}</span>
                </label>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Se guarda en este navegador y se propaga a los cuatro microfrontends por el contrato <code className="font-mono">THEME</code>.
          </p>
        </fieldset>
      </div>
    </>
  );
}
