import { AREAS, demoPath, LAB } from "./manifest";

/**
 * Búsqueda interna sobre el manifiesto: áreas, demos y conceptos. Pura y sin dependencias
 * (testeable). Normaliza acentos y mayúsculas; todas las palabras de la consulta deben
 * aparecer. Puntúa más alto lo que coincide en el título.
 */
export type SearchEntry = { path: string; title: string; kind: "Área" | "Demo"; area: string; summary: string; concepts: readonly string[] };

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9<>()$.+-]+/g, " ")
    .trim();

export const INDEX: readonly SearchEntry[] = AREAS.flatMap((area) => [
  ...(area.demos.length > 1 ? [{ path: area.id, title: area.label, kind: "Área" as const, area: LAB.short, summary: area.intro, concepts: area.demos.flatMap((d) => d.concepts) }] : []),
  ...area.demos.map((demo) => ({
    path: demoPath(area, demo),
    title: demo.title,
    kind: "Demo" as const,
    area: area.label,
    summary: demo.summary,
    concepts: demo.concepts,
  })),
]);

const prepared = INDEX.map((entry) => ({
  entry,
  title: normalize(entry.title),
  area: normalize(entry.area),
  concepts: normalize(entry.concepts.join(" ")),
  summary: normalize(entry.summary),
}));

export type SearchHit = SearchEntry & { score: number; matched: string[] };

export function search(query: string, limit = 8): SearchHit[] {
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (!tokens.length) return [];
  const hits: SearchHit[] = [];
  for (const p of prepared) {
    let score = 0;
    const matched: string[] = [];
    let all = true;
    for (const t of tokens) {
      const inTitle = p.title.includes(t);
      const inConcepts = p.concepts.includes(t);
      const inArea = p.area.includes(t);
      const inSummary = p.summary.includes(t);
      if (!inTitle && !inConcepts && !inArea && !inSummary) {
        all = false;
        break;
      }
      score += inTitle ? (p.title.startsWith(t) ? 6 : 4) : inConcepts ? 3 : inArea ? 2 : 1;
      if (inConcepts) matched.push(...p.entry.concepts.filter((c) => normalize(c).includes(t)));
    }
    if (all) hits.push({ ...p.entry, score: score + (p.entry.kind === "Área" ? 0.5 : 0), matched: [...new Set(matched)].slice(0, 3) });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
