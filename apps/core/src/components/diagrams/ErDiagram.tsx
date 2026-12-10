"use client";

import type { DataEntity, DataRelation } from "@portfolio/content";
import { useState } from "react";

const KEY_STYLE: Record<string, string> = {
  PK: "border-primary-ink/50 text-primary-ink",
  FK: "border-ev-complementary/50 text-ev-complementary",
  UK: "border-border-strong text-muted-foreground",
};

/**
 * Diagrama entidad-relación explorable. Las entidades se reorganizan en rejilla (móvil:
 * una columna); las relaciones son una lista accesible. Enfocar o señalar una relación
 * resalta sus dos entidades; seleccionar una entidad resalta sus relaciones.
 */
export function ErDiagram({ entities, relations }: { entities: DataEntity[]; relations: DataRelation[] }) {
  const [focus, setFocus] = useState<{ kind: "entity" | "relation"; value: string } | null>(null);

  const relKey = (r: DataRelation) => `${r.from}->${r.to}`;
  const highlighted = new Set<string>();
  if (focus?.kind === "relation") {
    const r = relations.find((x) => relKey(x) === focus.value);
    if (r) highlighted.add(r.from).add(r.to);
  } else if (focus?.kind === "entity") {
    highlighted.add(focus.value);
    for (const r of relations) if (r.from === focus.value || r.to === focus.value) highlighted.add(relKey(r)).add(r.from).add(r.to);
  }
  const dim = (key: string) => (focus && !highlighted.has(key) ? "opacity-45" : "opacity-100");

  return (
    <figure role="group" aria-label="Modelo entidad-relación ilustrativo" className="rounded-lg border border-border bg-background">
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[1fr_17rem]">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {entities.map((e) => {
            const selected = focus?.kind === "entity" && focus.value === e.name;
            return (
              <li key={e.name} className={`transition-opacity duration-200 ${dim(e.name)}`}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFocus(selected ? null : { kind: "entity", value: e.name })}
                  className={`w-full overflow-hidden rounded-md border text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 ${
                    highlighted.has(e.name) ? "border-primary-ink shadow-md" : "border-border-strong"
                  }`}
                >
                  <span className="flex items-center justify-between bg-surface-inverse px-3 py-2">
                    <span className="font-mono text-xs font-semibold text-inverse-foreground">{e.name}</span>
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-inverse" />
                  </span>
                  <span className="block divide-y divide-border bg-surface">
                    {e.columns.map((c) => (
                      <span key={c.name} className="flex items-center justify-between gap-2 px-3 py-1.5 font-mono text-[0.6875rem]">
                        <span className="flex min-w-0 items-center gap-1.5">
                          {c.key ? <span className={`rounded-xs border px-1 text-[0.5625rem] ${KEY_STYLE[c.key]}`}>{c.key}</span> : null}
                          <span className="truncate text-foreground">{c.name}</span>
                        </span>
                        <span className="shrink-0 text-muted-foreground">{c.type}</span>
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div>
          <p className="eyebrow">Relaciones</p>
          <ul className="mt-3 grid gap-2">
            {relations.map((r) => {
              const key = relKey(r);
              return (
                <li key={key} className={`transition-opacity duration-200 ${dim(key)}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setFocus({ kind: "relation", value: key })}
                    onMouseLeave={() => setFocus(null)}
                    onFocus={() => setFocus({ kind: "relation", value: key })}
                    onBlur={() => setFocus(null)}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-border-strong"
                  >
                    <span className="flex items-center gap-2 font-mono text-[0.6875rem] text-foreground">
                      {r.from}
                      <span className="rounded-full bg-surface-2 px-1.5 text-muted-foreground">{r.cardinality}</span>
                      {r.to}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{r.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Selecciona una entidad o recorre las relaciones con el teclado para resaltar sus vínculos.</p>
        </div>
      </div>
      <figcaption className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        Modelo ilustrativo de sincronización por lotes, diseñado para explicar las técnicas de esta página. No es el esquema de ningún cliente.
      </figcaption>
    </figure>
  );
}
