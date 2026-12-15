"use client";

import { PALETTE_META, PRESET_PALETTES, seedOf, type PaletteSeed, type ThemePalette, type ThemePreference } from "@portfolio/contracts";
import { useId } from "react";
import { useTheme } from "./ThemeProvider";

const MODES: { value: ThemePreference; label: string; short: string; icon: string }[] = [
  { value: "light", label: "Tema claro", short: "Claro", icon: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" },
  { value: "system", label: "Tema del sistema", short: "Sistema", icon: "M4 5h16v11H4zM9 20h6m-3-4v4" },
  { value: "dark", label: "Tema oscuro", short: "Oscuro", icon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" },
];

const SEED_FIELDS: { key: keyof PaletteSeed; label: string; share: string }[] = [
  { key: "base", label: "Fondo", share: "60 %" },
  { key: "ink", label: "Texto", share: "30 %" },
  { key: "accent", label: "Acento", share: "10 %" },
];

/** Muestra 60/30/10: las proporciones de la paleta son el propio indicador visual. */
function Swatch({ seed, className = "" }: { seed: PaletteSeed; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex overflow-hidden rounded-sm ring-1 ring-border-strong ${className}`}>
      <span className="h-full transition-[background-color] duration-300" style={{ width: "60%", background: seed.base }} />
      <span className="h-full transition-[background-color] duration-300" style={{ width: "30%", background: seed.ink }} />
      <span className="h-full transition-[background-color] duration-300" style={{ width: "10%", background: seed.accent }} />
    </span>
  );
}

function hslHex(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Semilla armónica: neutros teñidos del mismo tono y un acento complementario saturado. */
function randomSeed(): PaletteSeed {
  const h = Math.floor(Math.random() * 360);
  const accentHue = (h + 150 + Math.floor(Math.random() * 60)) % 360;
  const light = hslHex(h, 22 + Math.random() * 18, 90 + Math.random() * 5);
  const dark = hslHex(h, 25 + Math.random() * 20, 9 + Math.random() * 6);
  const darkBase = Math.random() < 0.3;
  return { base: darkBase ? dark : light, ink: darkBase ? light : dark, accent: hslHex(accentHue, 70 + Math.random() * 20, 48 + Math.random() * 8) };
}

const CHECK = (
  <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 6.2 5 8.5l4.5-5" />
  </svg>
);

const OPTION =
  "group/opt relative flex cursor-pointer flex-col gap-2 rounded-md border p-2 text-left transition-[border-color,background-color,transform] duration-200 ease-emphasized active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";

/**
 * Selector de tema (paleta × modo) accesible desde cualquier pantalla.
 * Popover API nativa: capa superior, descarte ligero, Escape y retorno del foco al botón
 * sin JavaScript propio. Radios nativos: flechas para moverse dentro de cada grupo.
 */
export function ThemeSwitcher() {
  const { preference, palette, customSeed, setPreference, setPalette, setCustomSeed } = useTheme();
  const panelId = useId();
  const titleId = `${panelId}-t`;
  const isCustom = palette === "custom";
  const name = isCustom ? "Personalizada" : PALETTE_META[palette].name;
  const seed = isCustom ? customSeed : seedOf(palette);
  const modeLabel = MODES.find((m) => m.value === preference)?.short.toLowerCase() ?? "";

  const radio = (p: ThemePalette) => (
    <input type="radio" name={`${panelId}-palette`} value={p} checked={palette === p} onChange={() => setPalette(p)} className="sr-only" />
  );

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        data-theme-origin=""
        aria-label={`Tema: ${name}, modo ${modeLabel}. Cambiar tema`}
        data-tip={`Tema · ${name}`}
        className="group/theme grid size-11 cursor-pointer place-items-center rounded-full border border-border bg-surface transition-[border-color,transform] duration-200 hover:border-border-strong active:scale-95"
      >
        <span aria-hidden="true" className="relative size-5 overflow-hidden rounded-full ring-1 ring-border-strong transition-transform duration-500 ease-emphasized group-hover/theme:rotate-180">
          <span className="absolute inset-0" style={{ background: `conic-gradient(${seed.base} 0 216deg, ${seed.ink} 216deg 324deg, ${seed.accent} 324deg 360deg)` }} />
        </span>
      </button>

      <div
        id={panelId}
        popover="auto"
        role="dialog"
        aria-labelledby={titleId}
        className="theme-popover m-0 max-h-[calc(100dvh-5.5rem)] w-[min(25rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-0 text-foreground shadow-lg"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-sm">
          <p id={titleId} className="eyebrow">Tema visual · <span className="normal-case tracking-normal text-foreground">{name}</span></p>
          <button
            type="button"
            popoverTarget={panelId}
            popoverTargetAction="hide"
            className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
            aria-label="Cerrar selector de tema"
            data-tip="Cerrar"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
              <path d="M3 3l10 10M13 3 3 13" />
            </svg>
          </button>
        </div>

        <fieldset className="px-3 pt-3">
          <legend className="sr-only">Modo</legend>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-border bg-background p-1">
            {MODES.map((opt) => {
              const checked = preference === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-[background-color,color] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring ${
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
        </fieldset>

        <fieldset className="p-3">
          <legend className="sr-only">Paleta</legend>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_PALETTES.map((p) => {
              const m = PALETTE_META[p];
              const checked = palette === p;
              return (
                <label key={p} title={m.description} className={`${OPTION} ${checked ? "border-foreground bg-surface-2" : "border-border hover:border-border-strong hover:bg-surface-2"}`}>
                  {radio(p)}
                  <Swatch seed={seedOf(p)} className="h-7 w-full transition-transform duration-300 ease-emphasized group-hover/opt:scale-[1.03]" />
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono text-[0.625rem] text-subtle-foreground">{m.index}</span>
                    <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold">{m.name}</span>
                    {checked ? <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">{CHECK}</span> : null}
                  </span>
                  <span className="sr-only">{m.description}</span>
                </label>
              );
            })}

            {/* Paleta personalizada: ocupa la fila completa y despliega su editor al elegirla. */}
            <div className={`col-span-2 rounded-md border transition-[border-color,background-color] duration-200 ${isCustom ? "border-foreground bg-surface-2" : "border-dashed border-border-strong hover:bg-surface-2"}`}>
              <label className={`${OPTION} flex-row items-center border-transparent`}>
                {radio("custom")}
                <Swatch seed={customSeed} className="h-7 w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.8125rem] font-semibold">Personalizada</span>
                  <span className="block text-xs text-muted-foreground">Tus tres colores, contraste AA garantizado</span>
                </span>
                {isCustom ? <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">{CHECK}</span> : null}
              </label>
              {isCustom ? (
                <div className="grid gap-3 border-t border-border px-3 pb-3 pt-3">
                  <div className="grid grid-cols-3 gap-2">
                    {SEED_FIELDS.map((f) => (
                      <label key={f.key} className="grid cursor-pointer gap-1 text-xs">
                        <span className="flex items-baseline justify-between gap-1">
                          <span className="font-medium">{f.label}</span>
                          <span className="font-mono text-[0.625rem] text-subtle-foreground">{f.share}</span>
                        </span>
                        <input
                          type="color"
                          value={customSeed[f.key]}
                          onChange={(e) => setCustomSeed({ ...customSeed, [f.key]: e.target.value.toLowerCase() })}
                          className="h-10 w-full cursor-pointer rounded-md border border-border-strong bg-background p-1"
                        />
                        <span className="font-mono text-[0.625rem] uppercase text-muted-foreground">{customSeed[f.key]}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomSeed(randomSeed())}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-surface-inverse px-3 text-xs font-medium text-inverse-foreground transition-transform duration-200 hover:-translate-y-px active:scale-95"
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 4h2.5c2.5 0 3.5 8 6 8H14M2 12h2.5c1 0 1.7-1.2 2.3-2.6M9.2 6.6C9.8 5.2 10.5 4 11.5 4H14M12 2l2 2-2 2M12 10l2 2-2 2" />
                      </svg>
                      Aleatoria
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomSeed(seedOf("ivory"))}
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-border-strong px-3 text-xs font-medium transition-colors hover:bg-surface"
                    >
                      Partir de Ivory
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Los tonos de texto, acento y estados se ajustan solos hasta 4,5:1 (WCAG AA) en claro y en oscuro.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Se guarda en este navegador y se propaga a los cuatro microfrontends por el contrato <code className="font-mono">THEME</code>.
          </p>
        </fieldset>
      </div>
    </>
  );
}
