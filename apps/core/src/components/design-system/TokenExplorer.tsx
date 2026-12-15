"use client";

import { useEffect, useMemo, useState } from "react";
import type { TokenFact } from "@/lib/repo-facts";

/** Muestra visual según el tipo de token (el valor real lo pinta el navegador). */
function Sample({ name, value }: { name: string; value: string }) {
  if (name.startsWith("--color-") || name.startsWith("--brand-")) return <span aria-hidden="true" className="block size-8 rounded-sm ring-1 ring-border-strong" style={{ background: `var(${name})` }} />;
  if (name.startsWith("--radius-")) return <span aria-hidden="true" className="block size-8 border-2 border-foreground" style={{ borderRadius: `var(${name})` }} />;
  if (name.startsWith("--shadow-")) return <span aria-hidden="true" className="block size-8 rounded-sm bg-surface" style={{ boxShadow: `var(${name})` }} />;
  if (/^--(space|container)-/.test(name)) return <span aria-hidden="true" className="block h-2 max-w-24 rounded-full bg-primary" style={{ width: `var(${name})` }} />;
  if (name.startsWith("--text-")) return <span aria-hidden="true" className="block truncate leading-none text-foreground" style={{ fontSize: `min(var(${name}), 2rem)` }}>Aa</span>;
  if (name.startsWith("--font-")) return <span aria-hidden="true" className="block text-lg text-foreground" style={{ fontFamily: `var(${name})` }}>Ag</span>;
  if (name.startsWith("--motion-") && /ms$/.test(value)) return <span aria-hidden="true" className="ds-motion block h-2 w-8 rounded-full bg-primary" style={{ animationDuration: `calc(var(${name}) * 4)` }} />;
  return <span aria-hidden="true" className="block size-8" />;
}

/**
 * Tokens con su valor calculado ahora mismo (cambia con modo, paleta, densidad, radios…)
 * y su proyección a Tailwind y Bootstrap extraída de los archivos del puente en build.
 */
export function TokenExplorer({ tokens }: { tokens: TokenFact[] | null }) {
  const groups = useMemo(() => [...new Set((tokens ?? []).map((t) => t.group))], [tokens]);
  const [group, setGroup] = useState(groups[0] ?? "");
  const [query, setQuery] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!tokens) return;
    const root = document.documentElement;
    const read = () => {
      const cs = getComputedStyle(root);
      setValues(Object.fromEntries(tokens.map((t) => [t.name, cs.getPropertyValue(t.name).trim()])));
    };
    const frame = requestAnimationFrame(read);
    // Cambios de tema o de preferencias = cambios de atributos en <html>.
    const mo = new MutationObserver(() => requestAnimationFrame(read));
    mo.observe(root, { attributes: true });
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
    };
  }, [tokens]);

  if (!tokens) return <p className="text-sm text-muted-foreground">El build no pudo leer tokens.css; no se muestran datos sustitutos.</p>;
  const q = query.trim().toLowerCase();
  const rows = tokens.filter((t) => (q ? `${t.name} ${t.tailwind.join(" ")} ${t.bootstrap.join(" ")}`.toLowerCase().includes(q) : t.group === group));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <div role="tablist" aria-label="Grupos de tokens" className="flex flex-wrap gap-1">
          {groups.map((g) => (
            <button key={g} type="button" role="tab" aria-selected={!q && group === g} onClick={() => { setGroup(g); setQuery(""); }} className={`min-h-9 rounded-full px-3 text-sm ${!q && group === g ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2"}`}>
              {g}
            </button>
          ))}
        </div>
        <label className="ml-auto grid gap-1 text-xs text-muted-foreground">
          Buscar en todos
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="radius, bs-primary, foreground…" className="min-h-10 rounded-md border border-border-strong bg-background px-2 text-sm text-foreground" />
        </label>
      </div>
      <div tabIndex={0} className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <caption className="sr-only">Tokens, valor calculado y correspondencia con Tailwind y Bootstrap</caption>
          <thead className="bg-surface-2 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-14 px-3 py-2 font-medium"><span className="sr-only">Muestra</span></th>
              <th scope="col" className="px-3 py-2 font-medium">Token</th>
              <th scope="col" className="px-3 py-2 font-medium">Valor calculado</th>
              <th scope="col" className="px-3 py-2 font-medium">Tailwind</th>
              <th scope="col" className="px-3 py-2 font-medium">Bootstrap</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {rows.map((t) => (
              <tr key={t.name} className="border-t border-border align-middle">
                <td className="px-3 py-2"><Sample name={t.name} value={values[t.name] ?? ""} /></td>
                <th scope="row" className="px-3 py-2 font-normal text-foreground">{t.name}</th>
                <td className="max-w-64 truncate px-3 py-2 text-muted-foreground" title={values[t.name]}>{values[t.name] || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.tailwind.join(", ") || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.bootstrap.join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        {tokens.length} tokens en el bloque base. Valores leídos con getComputedStyle y actualizados al cambiar tema o preferencias; la correspondencia procede de
        tailwind-theme.css y bootstrap-bridge.css.
      </p>
    </div>
  );
}
