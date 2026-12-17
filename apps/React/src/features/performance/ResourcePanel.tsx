import { useLayoutEffect, useState } from "react";

type Entry = { name: string; kb: string; ms: string; cached: boolean };

function readScripts(): Entry[] {
  return (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
    .filter((e) => e.initiatorType === "script" || e.name.endsWith(".js") || e.name.includes(".tsx"))
    .map((e) => ({
      name: e.name.split("/").pop()?.split("?")[0] ?? e.name,
      kb: e.transferSize ? (e.transferSize / 1024).toFixed(1) : "0",
      ms: e.duration.toFixed(1),
      cached: e.transferSize === 0,
    }))
    .slice(-12);
}

/**
 * Módulo cargado con React.lazy (chunk propio). Muestra la Resource Timing API del
 * navegador: scripts descargados en esta sesión, con tamaño transferido y duración reales.
 */
export default function ResourcePanel({ onCommit }: { onCommit: () => void }) {
  const [entries] = useState(readScripts);
  useLayoutEffect(() => {
    onCommit();
  }, [onCommit]);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-left text-xs">
        <caption className="mb-1 text-left text-muted-foreground">Últimos scripts registrados por Resource Timing (transferSize 0 = caché o mismo origen sin cabecera Timing-Allow-Origin)</caption>
        <thead className="text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="py-1 pr-2 font-medium">Archivo</th>
            <th scope="col" className="py-1 pr-2 text-right font-medium">KB transf.</th>
            <th scope="col" className="py-1 text-right font-medium">ms</th>
          </tr>
        </thead>
        <tbody className="font-mono text-foreground">
          {entries.map((e, i) => (
            <tr key={`${e.name}-${i}`} className="border-b border-border">
              <td className="max-w-[14rem] truncate py-1 pr-2">{e.name}</td>
              <td className="py-1 pr-2 text-right">{e.cached ? "caché" : e.kb}</td>
              <td className="py-1 text-right">{e.ms}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
