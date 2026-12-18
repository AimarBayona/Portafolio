"use client";

import {
  defaultWorkspace,
  encodeExperience,
  EXPERIENCE_URL_PARAM,
  exportExperience,
  FRAME_IDS,
  FRAME_META,
  MAX_PROFILES,
  normalizeOverride,
  PALETTE_META,
  PRESET_PALETTES,
  resolveAppPreferences,
  SETTINGS_SCHEMA,
  validateExperience,
  type AppOverride,
  type FrameAppearance,
  type PortfolioFrameId,
} from "@portfolio/contracts";
import { useId, useState } from "react";
import { useSettings } from "@/components/settings/SettingsProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useExperience } from "./experience-store";

const FIELDS = [
  { key: "density", label: "Densidad" },
  { key: "radius", label: "Radios" },
  { key: "font", label: "Tipografía" },
  { key: "motion", label: "Movimiento" },
  { key: "contrast", label: "Contraste" },
] as const satisfies readonly { key: keyof FrameAppearance; label: string }[];

const selectCls = "h-9 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring";
const smallBtn = "inline-flex min-h-9 items-center rounded-full border border-border-strong px-3 text-xs font-medium text-foreground hover:bg-surface-2 disabled:opacity-40 disabled:pointer-events-none";

/**
 * Nivel 2 de personalización: sobrescrituras por aplicación. «Heredar» elimina el campo, de
 * modo que la configuración global vuelve a mandar sin conflicto.
 */
export function AppPreferences({ initialApp }: { initialApp: PortfolioFrameId }) {
  const id = useId();
  const { prefs, update } = useExperience();
  const { theme, palette } = useTheme();
  const { appearance } = useSettings();
  const [app, setApp] = useState<PortfolioFrameId>(initialApp);
  const [profileName, setProfileName] = useState("");
  const [io, setIo] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string[] } | null>(null);

  const override = prefs.apps[app] ?? {};
  const effective = resolveAppPreferences({ theme, palette, appearance }, prefs.apps[app]);

  const patch = (fn: (o: AppOverride) => AppOverride) =>
    update((p) => {
      const next = normalizeOverride(fn(p.apps[app] ?? {}));
      const apps = { ...p.apps };
      if (next) apps[app] = next;
      else delete apps[app];
      return { ...p, apps };
    });

  const setAppearance = (key: keyof FrameAppearance, value: string) =>
    patch((o) => ({ ...o, appearance: { ...o.appearance, [key]: value || undefined } }));

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage({ tone: "ok", text: [ok] });
    } catch {
      setIo(text);
      setMessage({ tone: "ok", text: ["No se pudo usar el portapapeles: el contenido está en el cuadro de texto."] });
    }
  };

  const importJson = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(io);
    } catch {
      setMessage({ tone: "error", text: ["El texto no es JSON válido."] });
      return;
    }
    const result = validateExperience(parsed);
    if (!result.ok) {
      setMessage({ tone: "error", text: result.errors.slice(0, 8) });
      return;
    }
    update(() => result.value);
    setMessage({ tone: "ok", text: ["Configuración importada."] });
  };

  return (
    <section aria-labelledby={`${id}-t`} className="grid gap-5 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 id={`${id}-t`} className="eyebrow">
          Preferencias por aplicación
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">Global → aplicación → sesión. Lo que no sobrescribas se hereda de la configuración global.</p>
      </div>

      <div role="radiogroup" aria-label="Aplicación" className="flex flex-wrap gap-1">
        {FRAME_IDS.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={f === app}
            onClick={() => setApp(f)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs ${f === app ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2"}`}
          >
            <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: `var(--brand-${f})` }} />
            {FRAME_META[f].label}
            {prefs.apps[f] ? <span className="sr-only"> (con preferencias propias)</span> : null}
            {prefs.apps[f] ? <span aria-hidden="true">•</span> : null}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-muted-foreground">
          Modo
          <select className={selectCls} value={override.theme ?? ""} onChange={(e) => patch((o) => ({ ...o, theme: (e.target.value || undefined) as AppOverride["theme"] }))}>
            <option value="">Heredar ({theme === "dark" ? "oscuro" : "claro"})</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          Paleta
          <select className={selectCls} value={override.palette ?? ""} onChange={(e) => patch((o) => ({ ...o, palette: (e.target.value || undefined) as AppOverride["palette"] }))}>
            <option value="">Heredar ({palette === "custom" ? "personalizada" : PALETTE_META[palette].name})</option>
            {PRESET_PALETTES.map((p) => (
              <option key={p} value={p}>
                {PALETTE_META[p].name}
              </option>
            ))}
          </select>
        </label>
        {FIELDS.map((f) => (
          <label key={f.key} className="grid gap-1 text-xs text-muted-foreground">
            {f.label}
            <select className={selectCls} value={override.appearance?.[f.key] ?? ""} onChange={(e) => setAppearance(f.key, e.target.value)}>
              <option value="">Heredar ({appearance[f.key]})</option>
              {SETTINGS_SCHEMA[f.key].values.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Efectivo en {FRAME_META[app].label}: {effective.theme === "dark" ? "oscuro" : "claro"} · {effective.palette} · densidad {effective.appearance.density}.{" "}
        {effective.overridden.length ? `${effective.overridden.length} campo(s) propio(s).` : "Todo heredado."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={smallBtn} disabled={!prefs.apps[app]} onClick={() => patch(() => ({}))}>
          Restablecer {FRAME_META[app].label}
        </button>
        <button type="button" className={smallBtn} disabled={Object.keys(prefs.apps).length === 0} onClick={() => update((p) => ({ ...p, apps: {} }))}>
          Restablecer todas
        </button>
      </div>

      <div className="grid gap-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium text-foreground">Perfiles</h3>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const name = profileName.trim().slice(0, 40);
            if (!name) return;
            update((p) => ({ ...p, profiles: [...p.profiles.filter((x) => x.name !== name), { name, apps: p.apps }].slice(-MAX_PROFILES) }));
            setProfileName("");
          }}
        >
          <label className="sr-only" htmlFor={`${id}-pn`}>
            Nombre del perfil
          </label>
          <input id={`${id}-pn`} value={profileName} onChange={(e) => setProfileName(e.target.value)} maxLength={40} placeholder="Nombre del perfil" className={`${selectCls} min-w-0 flex-1`} />
          <button type="submit" className={smallBtn} disabled={!profileName.trim()}>
            Guardar
          </button>
        </form>
        {prefs.profiles.length ? (
          <ul className="grid gap-1 text-sm">
            {prefs.profiles.map((p) => (
              <li key={p.name} className="flex items-center justify-between gap-2 rounded-md bg-surface-2/60 px-2 py-1">
                <span className="truncate">{p.name}</span>
                <span className="flex gap-1">
                  <button type="button" className={smallBtn} onClick={() => update((x) => ({ ...x, apps: p.apps }))}>
                    Aplicar
                  </button>
                  <button type="button" className={smallBtn} onClick={() => update((x) => ({ ...x, profiles: x.profiles.filter((y) => y.name !== p.name) }))}>
                    Eliminar
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Sin perfiles. Guarda las preferencias actuales con un nombre (máximo {MAX_PROFILES}).</p>
        )}
      </div>

      <div className="grid gap-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium text-foreground">Exportar, importar y compartir</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={smallBtn} onClick={() => copy(`${window.location.origin}/workspace?${EXPERIENCE_URL_PARAM}=${encodeExperience(prefs)}`, "Enlace copiado: incluye preferencias por app y distribución, no tus perfiles.")}>
            Copiar enlace
          </button>
          <button type="button" className={smallBtn} onClick={() => setIo(exportExperience(prefs))}>
            Exportar JSON
          </button>
          <button type="button" className={smallBtn} disabled={!io.trim()} onClick={importJson}>
            Importar JSON
          </button>
          <button type="button" className={smallBtn} onClick={() => update((p) => ({ ...p, workspace: defaultWorkspace() }))}>
            Vaciar sesión
          </button>
        </div>
        <label className="sr-only" htmlFor={`${id}-io`}>
          JSON de configuración
        </label>
        <textarea id={`${id}-io`} value={io} onChange={(e) => setIo(e.target.value)} rows={4} spellCheck={false} placeholder='{"v":1,"apps":{…}}' className="w-full rounded-md border border-border bg-background p-2 font-mono text-[0.6875rem] text-foreground" />
        {message ? (
          <ul role={message.tone === "error" ? "alert" : "status"} className={`grid gap-0.5 text-xs ${message.tone === "error" ? "text-danger" : "text-success"}`}>
            {message.text.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
