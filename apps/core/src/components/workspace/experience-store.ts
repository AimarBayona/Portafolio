"use client";

import {
  coerceExperience,
  defaultExperience,
  EXPERIENCE_STORAGE_KEY,
  type ExperiencePreferences,
  type PortfolioFrameId,
} from "@portfolio/contracts";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { FrameStatus } from "@/components/lab/useFrameBridge";

/*
 * Store externo sobre localStorage (mismo patrón que la configuración global): una fuente,
 * varias pestañas sincronizadas por el evento `storage`, lectura tolerante a datos corruptos.
 */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readRaw(): string {
  try {
    return window.localStorage.getItem(EXPERIENCE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string): ExperiencePreferences {
  if (!raw) return defaultExperience();
  try {
    return coerceExperience(JSON.parse(raw));
  } catch {
    return defaultExperience();
  }
}

/** Última lectura: `update` encadena sobre ella aunque React aún no haya re-renderizado. */
function current(): ExperiencePreferences {
  return parse(readRaw());
}

export function writeExperience(next: ExperiencePreferences) {
  try {
    window.localStorage.setItem(EXPERIENCE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* sin almacenamiento: el cambio no persiste */
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === EXPERIENCE_STORAGE_KEY && emit();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const serverSnapshot = () => "";

export function useExperience() {
  const raw = useSyncExternalStore(subscribe, readRaw, serverSnapshot);
  const prefs = useMemo(() => parse(raw), [raw]);
  const update = useCallback((fn: (p: ExperiencePreferences) => ExperiencePreferences) => writeExperience(fn(current())), []);
  return { prefs, update };
}

const subscribeNoop = () => () => {};
/** `true` sólo en el cliente tras hidratar: evita desajustes con el HTML del servidor. */
export function useHydrated() {
  return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

/* ---- Métricas por pestaña para el Architecture Inspector (sólo memoria) ---- */

export type TabReport = {
  tabId: string;
  app: PortfolioFrameId;
  origin: string;
  status: FrameStatus;
  section: string | null;
  handshakeMs: number | null;
  rttMs: number | null;
  received: number;
  sent: number;
  rejected: number;
  overrides: string[];
};

let reports = new Map<string, TabReport>();
const reportListeners = new Set<() => void>();

export function setReport(report: TabReport) {
  const prev = reports.get(report.tabId);
  if (prev && JSON.stringify(prev) === JSON.stringify(report)) return;
  reports = new Map(reports).set(report.tabId, report);
  reportListeners.forEach((l) => l());
}

export function dropReport(tabId: string) {
  if (!reports.has(tabId)) return;
  reports = new Map(reports);
  reports.delete(tabId);
  reportListeners.forEach((l) => l());
}

const subscribeReports = (l: () => void) => {
  reportListeners.add(l);
  return () => void reportListeners.delete(l);
};
const emptyReports = new Map<string, TabReport>();

export function useReports() {
  return useSyncExternalStore(subscribeReports, () => reports, () => emptyReports);
}
