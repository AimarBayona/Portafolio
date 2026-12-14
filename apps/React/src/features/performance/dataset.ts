/** Dataset sintético y determinista para el banco de pruebas (no son datos reales). */
export type Row = { id: number; name: string; group: string; value: number };

const WORDS = ["alpha", "beta", "gamma", "delta", "omega", "sigma", "kappa", "lambda"];
const GROUPS = ["átomo", "molécula", "organismo", "plantilla"];

export const ROWS: readonly Row[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: i,
  name: `${WORDS[i % WORDS.length]}-${WORDS[(i * 7 + 3) % WORDS.length]}-${String(i).padStart(5, "0")}`,
  group: GROUPS[i % GROUPS.length]!,
  value: (i * 7919) % 1000,
}));

export function filterRows(rows: readonly Row[], query: string): readonly Row[] {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((r) => r.name.includes(q)) : rows;
}

/** Contador de commits de fila: lo incrementa cada fila en su layout effect (fuera del render). */
export const rowCommits = { count: 0 };
