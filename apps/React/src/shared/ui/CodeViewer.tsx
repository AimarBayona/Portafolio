import { Tabs } from "./Tabs";

/**
 * `code` debe venir de un import `?raw` del archivo real. `lines` permite mostrar un
 * extracto marcado (rango 1-based, inclusivo) sin reescribir el código.
 */
export type SourceFile = { path: string; code: string; lines?: [number, number] };

function slice(file: SourceFile) {
  const all = file.code.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  if (!file.lines) return { text: all.join("\n"), note: `${all.length} líneas` };
  const [from, to] = file.lines;
  return { text: all.slice(from - 1, to).join("\n"), note: `extracto · líneas ${from}–${Math.min(to, all.length)} de ${all.length}` };
}

/** Visor de archivos fuente con pestañas (usa el propio compound component Tabs). */
export function CodeViewer({ files, label }: { files: SourceFile[]; label: string }) {
  const first = files[0];
  if (!first) return <p className="text-sm text-muted-foreground">Sin archivos.</p>;
  return (
    <Tabs.Root defaultValue={first.path} variant="underline" size="sm">
      <Tabs.List label={label}>
        {files.map((f) => (
          <Tabs.Trigger key={f.path} value={f.path}>
            {f.path.split("/").pop()}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {files.map((f) => {
        const { text, note } = slice(f);
        return (
          <Tabs.Panel key={f.path} value={f.path}>
            <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
              src/{f.path} · {note}
            </p>
            <pre tabIndex={0} className="pf-code mt-2 max-h-[32rem] overflow-auto text-xs">
              <code>{text}</code>
            </pre>
          </Tabs.Panel>
        );
      })}
    </Tabs.Root>
  );
}
