import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "./icons";
import { AREAS } from "./manifest";
import { navigate } from "./router";
import { search, type SearchHit } from "./search";

const SUGGESTED: SearchHit[] = AREAS.map((a) => ({
  path: a.id,
  title: a.label,
  kind: "Área",
  area: a.title,
  summary: a.intro,
  concepts: [],
  score: 0,
  matched: [],
}));

/**
 * Búsqueda interna (Ctrl/⌘ K o «/»). `<dialog>` modal nativo: atrapa el foco, cierra con
 * Escape y deja inerte el resto. Patrón combobox + listbox con aria-activedescendant: el
 * foco permanece en el campo mientras las flechas recorren los resultados.
 */
export function SearchDialog({ open, onClose, onSearch }: { open: boolean; onClose: () => void; onSearch?: (query: string, hits: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const id = useId();
  const results = query.trim() ? search(query) : SUGGESTED;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      input.current?.select();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  const go = (hit: SearchHit | undefined) => {
    if (!hit) return;
    onSearch?.(query, results.length);
    navigate(hit.path);
    setQuery("");
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const delta = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (results.length ? (i + delta + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="lab-dialog m-auto mt-[12vh] w-[min(40rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-surface p-0 text-foreground shadow-2xl"
    >
      <h2 id={`${id}-title`} className="pf-sr-only">
        Buscar en el laboratorio
      </h2>
      <div className="flex items-center gap-2 border-b border-border px-4">
        <Icon name="search" className="text-muted-foreground" />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length ? `${id}-opt-${active}` : undefined}
          aria-autocomplete="list"
          aria-label="Buscar demos, áreas y conceptos"
          placeholder="Busca «memo», «portal», «zod»…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-14 flex-1 bg-transparent text-base outline-none placeholder:text-subtle-foreground"
        />
        <kbd className="hidden rounded border border-border px-1.5 font-mono text-[0.6875rem] text-muted-foreground sm:inline">Esc</kbd>
      </div>
      <p className="px-4 pt-3 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle-foreground" aria-live="polite">
        {query.trim() ? `${results.length} resultado${results.length === 1 ? "" : "s"}` : "Áreas del laboratorio"}
      </p>
      <ul id={`${id}-list`} role="listbox" aria-label="Resultados" className="max-h-[50vh] overflow-y-auto p-2">
        {results.map((hit, i) => (
          <li
            key={hit.path}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => go(hit)}
            className={`grid cursor-pointer gap-0.5 rounded-lg px-3 py-2.5 ${i === active ? "bg-surface-2" : ""}`}
          >
            <span className="flex items-center gap-2">
              <span className="font-mono text-[0.625rem] uppercase tracking-[0.08em] text-subtle-foreground">{hit.kind}</span>
              <span className="truncate font-medium">{hit.title}</span>
              {i === active ? <Icon name="arrowRight" size={14} className="ml-auto text-muted-foreground" /> : null}
            </span>
            <span className="line-clamp-1 text-[0.8125rem] text-muted-foreground">
              {hit.kind === "Demo" ? `${hit.area} · ` : ""}
              {hit.summary}
            </span>
            {hit.matched.length ? <span className="font-mono text-[0.6875rem] text-[var(--color-brand-ink)]">{hit.matched.join(" · ")}</span> : null}
          </li>
        ))}
        {query.trim() && results.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-muted-foreground">
            Sin resultados para «{query}». Prueba con un concepto: «Suspense», «Context», «validación».
          </li>
        ) : null}
      </ul>
      <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-2.5 text-[0.6875rem] text-muted-foreground">
        <span>
          <kbd className="font-mono">↑ ↓</kbd> moverse
        </span>
        <span>
          <kbd className="font-mono">Enter</kbd> abrir
        </span>
        <span>
          <kbd className="font-mono">Esc</kbd> cerrar
        </span>
      </p>
    </dialog>
  );
}
