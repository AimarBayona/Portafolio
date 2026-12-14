/** Extracto literal de un archivo real (ruta relativa a `src/app/`). Un spec verifica que siga existiendo. */
export type CodeExcerpt = { file: string; title: string; code: string };

/** Quita la sangría común y las líneas vacías de los extremos para mostrar el extracto. */
export function dedent(code: string): string {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indents = lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join('\n');
}
