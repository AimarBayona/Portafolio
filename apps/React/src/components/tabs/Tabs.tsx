import { createContext, use, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useControllableState } from "../../hooks/useControllableState";

/**
 * Compound component accesible (patrón WAI-ARIA Tabs) y genérico en el tipo de valor.
 * Uso: <Tabs.Root> <Tabs.List> <Tabs.Trigger/> </Tabs.List> <Tabs.Panel/> </Tabs.Root>
 */
type TabsContextValue = {
  value: string;
  select: (value: string) => void;
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(component: string) {
  const ctx = use(TabsContext);
  if (!ctx) throw new Error(`<Tabs.${component}> debe usarse dentro de <Tabs.Root>`);
  return ctx;
}

type RootProps<T extends string> = {
  children: ReactNode;
  defaultValue: T;
  value?: T;
  onValueChange?: (value: T) => void;
  className?: string;
};

function Root<T extends string>({ children, defaultValue, value, onValueChange, className }: RootProps<T>) {
  const [current, setCurrent] = useControllableState<T>({ value, defaultValue, onChange: onValueChange });
  const baseId = useId();
  return (
    <TabsContext value={{ value: current, select: (v) => setCurrent(v as T), baseId }}>
      <div className={className}>{children}</div>
    </TabsContext>
  );
}

function List({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // Navegación con flechas, Inicio y Fin (activación automática).
  const onKeyDown = (e: KeyboardEvent) => {
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])') ?? []);
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const next =
      e.key === "ArrowRight" ? (index + 1) % tabs.length
      : e.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length
      : e.key === "Home" ? 0
      : e.key === "End" ? tabs.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    tabs[next]?.focus();
    tabs[next]?.click();
  };

  return (
    <div ref={ref} role="tablist" aria-label={label} onKeyDown={onKeyDown} className={`flex gap-1 overflow-x-auto ${className}`}>
      {children}
    </div>
  );
}

function Trigger({ value, children }: { value: string; children: ReactNode }) {
  const ctx = useTabs("Trigger");
  const selected = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={`${ctx.baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      onClick={() => ctx.select(value)}
      className={`min-h-10 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-150 ${
        selected ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Panel({ value, children }: { value: string; children: ReactNode }) {
  const ctx = useTabs("Panel");
  if (ctx.value !== value) return null;
  return (
    <div role="tabpanel" id={`${ctx.baseId}-panel-${value}`} aria-labelledby={`${ctx.baseId}-tab-${value}`} tabIndex={0} className="pf-enter outline-none">
      {children}
    </div>
  );
}

export const Tabs = { Root, List, Trigger, Panel };
