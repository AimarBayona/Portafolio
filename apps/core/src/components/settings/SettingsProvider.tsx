"use client";

import {
  applySettingsToElement,
  coerceSettings,
  decodeSettings,
  DEFAULT_SETTINGS,
  diffSettings,
  encodeSettings,
  exportSettings,
  pickFrameAppearance,
  SETTINGS_STORAGE_KEY,
  SETTINGS_URL_PARAM,
  validateSettings,
  type FrameAppearance,
  type PortfolioSettings,
  type SettingKey,
} from "@portfolio/contracts";
import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

type ImportResult = { ok: true; warnings: string[] } | { ok: false; errors: string[] };

type SettingsContextValue = {
  /** Configuración efectiva (la compartida por URL, si se está previsualizando). */
  settings: PortfolioSettings;
  /** `true` tras la hidratación: antes, `settings` vale los valores por defecto del servidor. */
  hydrated: boolean;
  /** Subconjunto que viaja a los microfrontends en THEME (`appearance`). */
  appearance: FrameAppearance;
  set: <K extends SettingKey>(key: K, value: PortfolioSettings[K]) => void;
  /** Varios campos en una sola escritura (aleatorio, deshacer): un único render y un único evento. */
  setMany: (patch: Partial<PortfolioSettings>) => void;
  reset: () => void;
  exportJson: (theme?: Record<string, unknown>) => string;
  importJson: (text: string) => ImportResult;
  shareUrl: () => string;
  /** Configuración recibida por enlace, aplicada en previsualización (no guardada). */
  shared: PortfolioSettings | null;
  keepShared: () => void;
  discardShared: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

/* Store externo sobre localStorage: una fuente, varias pestañas sincronizadas. */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readRaw(): string {
  try {
    return window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function parse(raw: string): PortfolioSettings {
  try {
    return coerceSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persist(settings: PortfolioSettings) {
  const diff = diffSettings(settings);
  try {
    if (Object.keys(diff).length === 0) window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    else window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(diff));
  } catch {
    /* almacenamiento no disponible: el cambio vale sólo para esta sesión */
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === SETTINGS_STORAGE_KEY && emit();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => "{}";
const subscribeNoop = () => () => {};

export function SettingsProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRaw, getServerSnapshot);
  const stored = useMemo(() => parse(raw), [raw]);
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);

  // Enlace compartido `?cfg=`: se previsualiza sin sobrescribir lo guardado hasta que el visitante decide.
  const [shared, setShared] = useState<PortfolioSettings | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const cfg = url.searchParams.get(SETTINGS_URL_PARAM);
    delete document.documentElement.dataset["settingsPending"];
    if (!cfg) return;
    const decoded = decodeSettings(cfg);
    url.searchParams.delete(SETTINGS_URL_PARAM);
    window.history.replaceState(window.history.state, "", url);
    // Lectura de una fuente externa (la URL) una sola vez al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (decoded) setShared(decoded);
  }, []);

  const settings = shared ?? stored;

  // Proyección en <html>: el CSS de tokens y de layouts reacciona a los atributos.
  useEffect(() => {
    applySettingsToElement(document.documentElement, settings);
  }, [settings]);

  const set = useCallback(
    <K extends SettingKey>(key: K, value: PortfolioSettings[K]) => {
      if (shared) {
        setShared({ ...shared, [key]: value });
        return;
      }
      persist({ ...parse(readRaw()), [key]: value });
    },
    [shared],
  );

  const setMany = useCallback(
    (patch: Partial<PortfolioSettings>) => {
      if (shared) {
        setShared({ ...shared, ...patch });
        return;
      }
      persist({ ...parse(readRaw()), ...patch });
    },
    [shared],
  );

  const reset = useCallback(() => {
    setShared(null);
    persist({ ...DEFAULT_SETTINGS });
  }, []);

  const exportJson = useCallback((theme?: Record<string, unknown>) => exportSettings(settings, theme), [settings]);

  const importJson = useCallback((text: string): ImportResult => {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, errors: ["El texto no es JSON válido."] };
    }
    const result = validateSettings(data);
    if (!result.ok) return result;
    setShared(null);
    persist(result.value);
    return { ok: true, warnings: result.warnings };
  }, []);

  const shareUrl = useCallback(() => {
    const url = new URL(window.location.href);
    url.hash = "";
    const encoded = encodeSettings(settings);
    if (encoded !== encodeSettings(DEFAULT_SETTINGS)) url.searchParams.set(SETTINGS_URL_PARAM, encoded);
    else url.searchParams.delete(SETTINGS_URL_PARAM);
    return url.toString();
  }, [settings]);

  const keepShared = useCallback(() => {
    if (shared) persist(shared);
    setShared(null);
  }, [shared]);
  const discardShared = useCallback(() => setShared(null), []);

  const appearanceKey = JSON.stringify(pickFrameAppearance(settings));
  const appearance = useMemo(() => JSON.parse(appearanceKey) as FrameAppearance, [appearanceKey]);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, hydrated, appearance, set, setMany, reset, exportJson, importJson, shareUrl, shared, keepShared, discardShared }),
    [settings, hydrated, appearance, set, setMany, reset, exportJson, importJson, shareUrl, shared, keepShared, discardShared],
  );
  return (
    <SettingsContext value={value}>
      {children}
      {shared ? <SharedBanner onKeep={keepShared} onDiscard={discardShared} /> : null}
    </SettingsContext>
  );
}

function SharedBanner({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  return (
    <div role="region" aria-label="Configuración compartida" className="no-print fixed inset-x-3 bottom-3 z-[var(--z-toast)] mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-lg border border-border-strong bg-surface p-3 pl-4 text-sm shadow-lg">
      <p className="min-w-0 flex-1 text-foreground">Estás viendo una configuración compartida por enlace. No se ha guardado.</p>
      <div className="flex gap-2">
        <button type="button" onClick={onDiscard} className="min-h-10 rounded-full border border-border-strong px-4 text-foreground hover:bg-surface-2">
          Descartar
        </button>
        <button type="button" onClick={onKeep} className="min-h-10 rounded-full bg-surface-inverse px-4 font-medium text-inverse-foreground hover:opacity-90">
          Conservar
        </button>
      </div>
    </div>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = use(SettingsContext);
  if (!ctx) throw new Error("useSettings debe usarse dentro de <SettingsProvider>");
  return ctx;
}
