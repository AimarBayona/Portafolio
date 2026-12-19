import { PALETTE_META, PRESET_PALETTES, type FrameAppearance, type PresetPalette, type ThemeMode } from "@portfolio/contracts";
import { TEMPLATE_IDS, TEMPLATES } from "@portfolio/onboarding";
import { useId, type ReactNode } from "react";
import { Icon } from "../icons";
import { engine, updatePrefs, useOnboardingPrefs } from "../onboarding/store";
import { Sheet } from "../Sheet";
import { labSettings, SURFACES, useLabSettings, type Surface } from "./store";

type Option<V extends string> = { value: V; label: string };

const LABELS = {
  theme: { light: "Claro", dark: "Oscuro" },
  font: { geist: "Geist", serif: "Serif", system: "Sistema", mono: "Mono" },
  textScale: { "90": "90 %", "100": "100 %", "112": "112 %", "125": "125 %" },
  density: { compact: "Compacta", comfortable: "Cómoda", spacious: "Amplia" },
  radius: { square: "Rectos", soft: "Suaves", round: "Redondeados" },
  shadow: { flat: "Planas", soft: "Suaves", deep: "Profundas" },
  motion: { off: "Sin animación", fast: "Rápido", normal: "Normal", slow: "Lento" },
  reduceMotion: { system: "Según el sistema", always: "Siempre reducido" },
  contrast: { standard: "Estándar", high: "Alto" },
  focus: { standard: "Estándar", enhanced: "Reforzado" },
  surface: { outlined: "Con borde", elevated: "Elevados", filled: "Rellenos" },
} as const;

const opts = <K extends keyof typeof LABELS>(key: K) => Object.entries(LABELS[key]).map(([value, label]) => ({ value, label })) as Option<Extract<keyof (typeof LABELS)[K], string>>[];

/** Fila de preferencia: control + estado (heredado de dónde, o personalizado) + «Heredar». */
function Row({ label, overridden, inheritedLabel, source, onInherit, children }: { label: string; overridden: boolean; inheritedLabel: string; source: string; onInherit: () => void; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-border py-3 last:border-b-0" data-pref={label}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {overridden ? (
          <>
            <span className="lab-chip lab-chip-brand">Personalizado en React</span>
            <button type="button" className="lab-link ml-auto text-xs" onClick={onInherit} aria-label={`${label}: volver a heredar (${inheritedLabel})`}>
              Heredar ({inheritedLabel})
            </button>
          </>
        ) : (
          <span className="lab-chip">
            Heredado {source} · {inheritedLabel}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function Choice<V extends string>({ legend, value, options, onChange }: { legend: string; value: V; options: Option<V>[]; onChange: (v: V) => void }) {
  const name = useId();
  return (
    <fieldset className="lab-segmented" aria-label={legend}>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const APPEARANCE_ROWS: { key: keyof FrameAppearance & keyof typeof LABELS; label: string; group: string }[] = [
  { key: "font", label: "Tipografía", group: "Tipografía" },
  { key: "textScale", label: "Tamaño del texto", group: "Tipografía" },
  { key: "density", label: "Densidad", group: "Espaciado y forma" },
  { key: "radius", label: "Bordes y radios", group: "Espaciado y forma" },
  { key: "shadow", label: "Sombras", group: "Espaciado y forma" },
  { key: "motion", label: "Movimiento y animaciones", group: "Movimiento" },
  { key: "reduceMotion", label: "Reducir movimiento", group: "Movimiento" },
  { key: "contrast", label: "Contraste", group: "Accesibilidad" },
  { key: "focus", label: "Indicador de foco", group: "Accesibilidad" },
];

export function SettingsDialog({ open, onClose, onOpenEditor, onOpenTours }: { open: boolean; onClose: () => void; onOpenEditor: () => void; onOpenTours: () => void }) {
  const s = useLabSettings();
  const prefs = useOnboardingPrefs();
  const source = s.inherited.source === "host" ? "del portafolio" : "por defecto";
  const ov = s.override;
  const label = <K extends keyof typeof LABELS>(key: K, value: string) => (LABELS[key] as Record<string, string>)[value] ?? value;
  const paletteName = (p: string) => (p === "custom" ? "Personalizada" : PALETTE_META[p as PresetPalette]?.name ?? p);
  const overriddenCount = s.effective.overridden.length;

  const groups = [...new Set(APPEARANCE_ROWS.map((r) => r.group))];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="right"
      title="Configuración de React Lab"
      description={
        s.inherited.source === "host"
          ? "Lo que no personalices aquí se hereda del portafolio (incluidas las preferencias de React definidas en el Workspace). Los cambios sólo afectan a este laboratorio."
          : "Fuera del portafolio se heredan el tema del sistema y los valores por defecto. Los cambios sólo afectan a este laboratorio."
      }
      footer={
        <>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {overriddenCount ? `${overriddenCount} valor${overriddenCount === 1 ? "" : "es"} personalizado${overriddenCount === 1 ? "" : "s"}` : "Todo heredado"}
          </span>
          <button type="button" className="lab-btn ml-auto" disabled={!overriddenCount} onClick={() => labSettings.reset()}>
            <Icon name="restart" size={14} /> Restaurar apariencia
          </button>
        </>
      }
    >
      <div className="grid gap-6">
        <section aria-labelledby="set-look" className="grid">
          <h3 id="set-look" className="lab-eyebrow mb-1">
            Tema y color
          </h3>
          <Row label="Tema" overridden={ov.theme !== undefined} inheritedLabel={label("theme", s.inherited.theme)} source={source} onInherit={() => labSettings.setTheme(undefined)}>
            <Choice<ThemeMode> legend="Tema" value={s.effective.theme} options={opts("theme")} onChange={(v) => labSettings.setTheme(v)} />
          </Row>
          <Row label="Paleta" overridden={ov.palette !== undefined} inheritedLabel={paletteName(s.inherited.palette)} source={source} onInherit={() => labSettings.setPalette(undefined)}>
            <fieldset className="grid grid-cols-4 gap-2" aria-label="Paleta">
              {PRESET_PALETTES.map((p) => {
                const meta = PALETTE_META[p];
                const on = s.effective.palette === p;
                return (
                  <label key={p} className={`lab-swatch ${on ? "is-on" : ""}`}>
                    <input type="radio" name="lab-palette" value={p} checked={on} onChange={() => labSettings.setPalette(p)} className="pf-sr-only" />
                    <span className="flex h-7 overflow-hidden rounded-md border border-border" aria-hidden="true">
                      {meta.swatch.map((c) => (
                        <span key={c} className="flex-1" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="truncate text-xs">{meta.name}</span>
                  </label>
                );
              })}
            </fieldset>
          </Row>
        </section>

        {groups.map((group) => (
          <section key={group} aria-label={group} className="grid">
            <h3 className="lab-eyebrow mb-1">{group}</h3>
            {APPEARANCE_ROWS.filter((r) => r.group === group).map((r) => (
              <Row
                key={r.key}
                label={r.label}
                overridden={ov.appearance?.[r.key] !== undefined}
                inheritedLabel={label(r.key, s.inherited.appearance[r.key])}
                source={source}
                onInherit={() => labSettings.setAppearance(r.key, undefined)}
              >
                <Choice legend={r.label} value={s.effective.appearance[r.key]} options={opts(r.key)} onChange={(v) => labSettings.setAppearance(r.key, v as never)} />
              </Row>
            ))}
            {group === "Espaciado y forma" ? (
              <Row label="Paneles y tarjetas" overridden={ov.surface !== undefined} inheritedLabel={label("surface", "outlined")} source="del laboratorio" onInherit={() => labSettings.setSurface(undefined)}>
                <Choice<Surface> legend="Paneles y tarjetas" value={s.effective.surface} options={SURFACES.map((v) => ({ value: v, label: LABELS.surface[v] }))} onChange={(v) => labSettings.setSurface(v)} />
              </Row>
            ) : null}
          </section>
        ))}

        <section aria-labelledby="set-onb" className="grid gap-3">
          <h3 id="set-onb" className="lab-eyebrow">
            Onboarding
          </h3>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1" checked={prefs.autoStart} onChange={(e) => updatePrefs({ autoStart: e.target.checked })} />
            <span>
              Ofrecer el recorrido inicial en la primera visita
              <span className="block text-xs text-muted-foreground">Una invitación discreta; nunca se abre solo.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1" checked={prefs.contextual} onChange={(e) => updatePrefs({ contextual: e.target.checked })} />
            <span>
              Mostrar el recorrido del área en cada área y demo
              <span className="block text-xs text-muted-foreground">Botón «Recorrido» junto al título cuando el área tiene uno.</span>
            </span>
          </label>
          <label className="grid gap-1 text-sm">
            Plantilla de los recorridos
            <select className="lab-input" value={prefs.template} onChange={(e) => updatePrefs({ template: e.target.value as (typeof TEMPLATE_IDS)[number] })}>
              {TEMPLATE_IDS.map((id) => (
                <option key={id} value={id}>
                  {TEMPLATES[id].label} — {TEMPLATES[id].summary}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="lab-btn" onClick={onOpenEditor}>
              <Icon name="pen" size={14} /> Abrir el editor
            </button>
            <button type="button" className="lab-btn" onClick={onOpenTours}>
              <Icon name="route" size={14} /> Ver recorridos
            </button>
            <button type="button" className="lab-btn" onClick={() => engine.reset()}>
              <Icon name="restart" size={14} /> Restablecer progreso
            </button>
          </div>
        </section>

        <section aria-labelledby="set-scope" className="grid gap-2">
          <h3 id="set-scope" className="lab-eyebrow">
            Dónde se guardan
          </h3>
          <Choice
            legend="Alcance de la configuración"
            value={s.scope}
            options={[
              { value: "persistent", label: "En este navegador" },
              { value: "session", label: "Sólo esta sesión" },
            ]}
            onChange={(v) => labSettings.setScope(v)}
          />
          <p className="text-xs text-muted-foreground">
            «Sólo esta sesión» guarda los cambios hasta cerrar la pestaña. Restaurar la apariencia no borra el onboarding (tiene su propia restauración en el editor).
          </p>
        </section>
      </div>
    </Sheet>
  );
}
