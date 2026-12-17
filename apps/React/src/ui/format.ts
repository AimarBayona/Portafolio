import type { Priority } from "../domain/types.js";

export const PRIORITY_LABEL: Record<Priority, string> = { low: "Baja", medium: "Media", high: "Alta", critical: "Crítica" };

const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });
const relFmt = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

export function relative(iso: string, now = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  const abs = Math.abs(diff);
  if (abs < 3_600_000) return relFmt.format(Math.round(diff / 60_000), "minute");
  if (abs < 86_400_000) return relFmt.format(Math.round(diff / 3_600_000), "hour");
  return relFmt.format(Math.round(diff / 86_400_000), "day");
}
