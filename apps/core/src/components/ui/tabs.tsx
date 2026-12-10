"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type TabItem = { id: string; label: string; content: ReactNode };

/**
 * Pestañas accesibles (patrón WAI-ARIA con activación automática): flechas, Home y End.
 * El contenido llega ya renderizado desde el servidor, así que el cliente sólo alterna
 * visibilidad; los paneles inactivos usan `hidden` (fuera del árbol de accesibilidad).
 */
export function Tabs({ items, label }: { items: TabItem[]; label: string }) {
  const baseId = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent, i: number) => {
    const last = items.length - 1;
    const next = e.key === "ArrowRight" ? (i + 1) % items.length : e.key === "ArrowLeft" ? (i - 1 + items.length) % items.length : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-border">
        {items.map((item, i) => {
          const selected = i === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${i}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative min-h-11 whitespace-nowrap px-4 text-sm transition-colors duration-150 ${selected ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {item.label}
              <span aria-hidden="true" className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary-ink transition-transform duration-200 ease-emphasized ${selected ? "scale-x-100" : "scale-x-0"}`} />
            </button>
          );
        })}
      </div>
      {items.map((item, i) => (
        <div key={item.id} role="tabpanel" id={`${baseId}-panel-${i}`} aria-labelledby={`${baseId}-tab-${i}`} hidden={i !== active} className="pt-4">
          {i === active ? <div className="pf-enter">{item.content}</div> : item.content}
        </div>
      ))}
    </div>
  );
}
