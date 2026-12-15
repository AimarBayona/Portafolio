import type { PackageFact, QualityReport } from "@/lib/repo-facts";

/** Architecture Explorer: dependencias reales entre workspaces, leídas de sus package.json en build. */
export function ArchitectureExplorer({ packages }: { packages: PackageFact[] | null }) {
  if (!packages) return <p className="text-sm text-muted-foreground">El build no tuvo acceso a los package.json del monorepo; no se muestra ningún dato sustituto.</p>;
  const shared = packages.filter((p) => p.kind === "package");
  return (
    <div className="grid gap-4">
      <div tabIndex={0} className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Workspaces del monorepo y sus dependencias</caption>
          <thead className="bg-surface-2 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Workspace</th>
              {shared.map((s) => (
                <th key={s.name} scope="col" className="px-3 py-2 font-mono font-medium">{s.name.replace("@portfolio/", "")}</th>
              ))}
              <th scope="col" className="px-3 py-2 font-medium">Stack declarado</th>
            </tr>
          </thead>
          <tbody>
            {packages.map((p) => (
              <tr key={p.name} className="border-t border-border align-top">
                <th scope="row" className="px-3 py-2.5 font-normal">
                  <span className="font-mono text-xs text-foreground">{p.name}</span>
                  <span className="block font-mono text-[0.6875rem] text-subtle-foreground">{p.dir}</span>
                </th>
                {shared.map((s) => (
                  <td key={s.name} className="px-3 py-2.5 text-center">
                    {p.internal.includes(s.name) ? <span className="text-success" aria-label="depende">●</span> : <span className="text-subtle-foreground" aria-label="no depende">·</span>}
                  </td>
                ))}
                <td className="px-3 py-2.5 font-mono text-[0.6875rem] text-muted-foreground">{p.main.map((m) => `${m.name} ${m.version}`).join(" · ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Regla comprobable en la tabla: las aplicaciones dependen de los paquetes compartidos y nunca entre sí; <code className="font-mono">contracts</code> y{" "}
        <code className="font-mono">content</code> no dependen de ningún framework.
      </p>
    </div>
  );
}

/** Quality Center: último informe real de `pnpm quality` (fecha y commit incluidos). */
export function QualityCenter({ report }: { report: QualityReport | null }) {
  if (!report)
    return (
      <p className="text-sm text-muted-foreground">
        No hay informe generado. Ejecuta <code className="font-mono">pnpm quality</code> en la raíz: escribe docs/testing/quality-report.json y el siguiente build lo publica aquí.
      </p>
    );
  const passed = report.checks.filter((c) => c.status === "passed").length;
  const date = new Date(report.generatedAt);
  return (
    <div className="grid gap-3">
      <p className="text-sm text-foreground">
        <strong>{passed}/{report.checks.length}</strong> comprobaciones superadas ·{" "}
        <time dateTime={report.generatedAt}>{date.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" })}</time>
        {report.commit ? <> · commit <code className="font-mono">{report.commit}</code></> : null} · Node {report.node}
      </p>
      <ul className="grid gap-2">
        {report.checks.map((c) => (
          <li key={c.id} className="grid gap-1 rounded-md border border-border bg-surface p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-4">
            <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${c.status === "passed" ? "text-success" : "text-danger"}`}>
              <span aria-hidden="true">{c.status === "passed" ? "✓" : "✕"}</span>
              {c.status === "passed" ? "Superada" : "Fallida"}
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-foreground">{c.label}</span>
              <code className="block truncate font-mono text-[0.6875rem] text-muted-foreground">{c.command}</code>
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {c.summary} · {(c.durationMs / 1000).toFixed(1)} s
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        El informe refleja la última ejecución local o de CI que lo generó, no el estado en tiempo real. Las pruebas E2E y de accesibilidad (axe) requieren el
        ecosistema en marcha y se documentan en docs/TESTING.md.
      </p>
    </div>
  );
}
