import { createContext, use, useId, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from "react";
import { useControllableState } from "../hooks/useControllableState";

/**
 * Compound component accesible (patrón WAI-ARIA Tabs) y genérico en el tipo de valor.
 * Uso: <Tabs.Root> <Tabs.List> <Tabs.Trigger/> </Tabs.List> <Tabs.Panel/> </Tabs.Root>
 *
 * - Controlado (`value` + `onValueChange`) o no controlado (`defaultValue`).
 * - Orientación horizontal/vertical, activación automática o manual (WAI-ARIA).
 * - `ref` como prop normal (React 19): sin forwardRef.
 */
export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivation = "automatic" | "manual";
export type TabsVariant = "pill" | "underline";
export type TabsSize = "sm" | "md";
export type ChangeReason = "pointer" | "keyboard";

type TabsContextValue = {
  value: string;
  select: (value: string, reason: ChangeReason) => void;
  baseId: string;
  orientation: TabsOrientation;
  activation: TabsActivation;
  variant: TabsVariant;
  size: TabsSize;
  disabled: boolean;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(component: string) {
  const ctx = use(TabsContext);
  if (!ctx) throw new Error(`<Tabs.${component}> debe usarse dentro de <Tabs.Root>`);
  return ctx;
}

export type TabsRootProps<T extends string> = {
  children: ReactNode;
  defaultValue: T;
  value?: T;
  onValueChange?: (value: T, details: { reason: ChangeReason }) => void;
  orientation?: TabsOrientation;
  activationMode?: TabsActivation;
  variant?: TabsVariant;
  size?: TabsSize;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

function Root<T extends string>({
  children,
  defaultValue,
  value,
  onValueChange,
  orientation = "horizontal",
  activationMode = "automatic",
  variant = "pill",
  size = "md",
  disabled = false,
  className = "",
  ref,
}: TabsRootProps<T>) {
  const [current, setCurrent] = useControllableState<T>({ value, defaultValue });
  const baseId = useId();
  const select = (next: string, reason: ChangeReason) => {
    if (disabled || next === current) return;
    setCurrent(next as T);
    onValueChange?.(next as T, { reason });
  };
  const layout = orientation === "vertical" ? "flex flex-col gap-3 sm:flex-row" : "";
  return (
    <TabsContext value={{ value: current, select, baseId, orientation, activation: activationMode, variant, size, disabled }}>
      <div ref={ref} data-orientation={orientation} className={`${layout} ${className}`}>
        {children}
      </div>
    </TabsContext>
  );
}

const NEXT_KEY = { horizontal: "ArrowRight", vertical: "ArrowDown" } as const;
const PREV_KEY = { horizontal: "ArrowLeft", vertical: "ArrowUp" } as const;

function List({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  const ctx = useTabs("List");
  const ref = useRef<HTMLDivElement>(null);

  // Roving tabindex: si ningún trigger está seleccionado (valor inexistente o deshabilitado),
  // el primero habilitado recibe el foco con Tab para que la lista no quede inalcanzable.
  useLayoutEffect(() => {
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    if (tabs.some((t) => t.getAttribute("aria-selected") === "true" && !t.disabled)) return;
    const first = tabs.find((t) => !t.disabled);
    if (first) first.tabIndex = 0;
  });

  const onKeyDown = (e: KeyboardEvent) => {
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])') ?? []);
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const next =
      e.key === NEXT_KEY[ctx.orientation] ? (index + 1) % tabs.length
      : e.key === PREV_KEY[ctx.orientation] ? (index - 1 + tabs.length) % tabs.length
      : e.key === "Home" ? 0
      : e.key === "End" ? tabs.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    const target = tabs[next];
    target?.focus();
    // Activación automática: mover el foco selecciona. Manual: Enter/Espacio (click nativo).
    if (target && ctx.activation === "automatic") ctx.select(target.dataset["value"] ?? "", "keyboard");
  };

  const direction = ctx.orientation === "vertical" ? "flex-col sm:min-w-40" : "overflow-x-auto";
  const underline = ctx.variant === "underline" ? (ctx.orientation === "vertical" ? "border-l border-border" : "border-b border-border") : "";
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      aria-orientation={ctx.orientation}
      onKeyDown={onKeyDown}
      className={`flex gap-1 ${direction} ${underline} ${className}`}
    >
      {children}
    </div>
  );
}

const SIZE = { sm: "min-h-8 px-3 text-xs", md: "min-h-10 px-4 text-sm" } as const;

function Trigger({ value, children, disabled = false, ref }: { value: string; children: ReactNode; disabled?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const ctx = useTabs("Trigger");
  const selected = ctx.value === value;
  const isDisabled = disabled || ctx.disabled;
  const onClick = (e: MouseEvent) => ctx.select(value, e.detail === 0 ? "keyboard" : "pointer");
  const look =
    ctx.variant === "pill"
      ? `rounded-full ${selected ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"}`
      : `rounded-none ${ctx.orientation === "vertical" ? "-ml-px border-l-2 text-left" : "-mb-px border-b-2"} ${
          selected ? "border-brand-ink text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
        }`;
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      data-value={value}
      id={`${ctx.baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      tabIndex={selected && !isDisabled ? 0 : -1}
      disabled={isDisabled}
      onClick={onClick}
      className={`whitespace-nowrap transition-colors duration-150 disabled:opacity-50 ${SIZE[ctx.size]} ${look}`}
    >
      {children}
    </button>
  );
}

function Panel({ value, children }: { value: string; children: ReactNode }) {
  const ctx = useTabs("Panel");
  if (ctx.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      tabIndex={0}
      className="pf-enter min-w-0 flex-1 outline-none"
    >
      {children}
    </div>
  );
}

export const Tabs = { Root, List, Trigger, Panel };
