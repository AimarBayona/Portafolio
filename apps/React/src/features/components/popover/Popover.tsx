import { createContext, use, useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { useControllableState } from "../../../shared/hooks/useControllableState";
import { mergeRefs } from "../../../shared/lib/refs";

/**
 * Popover no modal como compound component.
 * - `portal`: el contenido se monta en document.body con createPortal, escapando de
 *   contenedores con overflow:hidden; sin portal queda recortado (se ve en el playground).
 * - Escape y clic exterior cierran; el foco entra al abrir y vuelve al trigger al cerrar.
 * - onOpenChange informa el motivo del cambio para que el consumidor pueda auditarlo.
 */
export type OpenReason = "trigger" | "escape" | "outside" | "close-button";
export type PopoverAlign = "start" | "end";

type Ctx = {
  open: boolean;
  setOpen: (open: boolean, reason: OpenReason) => void;
  registerTrigger: (node: HTMLButtonElement | null) => void;
  getTrigger: () => HTMLButtonElement | null;
  contentId: string;
  portal: boolean;
  align: PopoverAlign;
  closeOnEscape: boolean;
  closeOnOutside: boolean;
};

const PopoverContext = createContext<Ctx | null>(null);

function usePopover(component: string) {
  const ctx = use(PopoverContext);
  if (!ctx) throw new Error(`<Popover.${component}> debe usarse dentro de <Popover.Root>`);
  return ctx;
}

export type PopoverRootProps = {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: { reason: OpenReason }) => void;
  portal?: boolean;
  align?: PopoverAlign;
  closeOnEscape?: boolean;
  closeOnOutside?: boolean;
};

function Root({
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  portal = true,
  align = "start",
  closeOnEscape = true,
  closeOnOutside = true,
}: PopoverRootProps) {
  const [current, setCurrent] = useControllableState<boolean>({ value: open, defaultValue: defaultOpen });
  const trigger = useRef<HTMLButtonElement | null>(null);
  const contentId = useId();
  const registerTrigger = useCallback((node: HTMLButtonElement | null) => {
    trigger.current = node;
  }, []);
  const getTrigger = useCallback(() => trigger.current, []);
  const setOpen = (next: boolean, reason: OpenReason) => {
    if (next === current) return;
    setCurrent(next);
    onOpenChange?.(next, { reason });
    // Devolver el foco al trigger salvo en clic exterior (el usuario ya eligió otro destino).
    if (!next && reason !== "outside") trigger.current?.focus();
  };
  return (
    <PopoverContext value={{ open: current, setOpen, registerTrigger, getTrigger, contentId, portal, align, closeOnEscape, closeOnOutside }}>
      <div className="relative inline-block">{children}</div>
    </PopoverContext>
  );
}

/** `className` sustituye el estilo por defecto (el shell del laboratorio lo usa como herramienta). */
function Trigger({ children, ref, className }: { children: ReactNode; ref?: Ref<HTMLButtonElement>; className?: string }) {
  const ctx = usePopover("Trigger");
  return (
    <button
      ref={mergeRefs(ctx.registerTrigger, ref)}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.contentId : undefined}
      onClick={() => ctx.setOpen(!ctx.open, "trigger")}
      className={className ?? "inline-flex min-h-10 items-center gap-2 rounded-full border border-border-strong px-4 text-sm text-foreground hover:bg-surface-2"}
    >
      {children}
      <span aria-hidden="true" className="text-xs">{ctx.open ? "▲" : "▼"}</span>
    </button>
  );
}

function Content({ children, label }: { children: ReactNode; label: string }) {
  const ctx = usePopover("Content");
  const ref = useRef<HTMLDivElement>(null);
  const { open, portal, align, getTrigger, setOpen, closeOnEscape, closeOnOutside } = ctx;

  // Posicionamiento en portal: escritura directa de estilos (sin estado → sin render extra).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open || !portal || !el) return;
    const place = () => {
      const t = getTrigger();
      if (!t) return;
      const r = t.getBoundingClientRect();
      const width = el.offsetWidth;
      const max = document.documentElement.clientWidth - width - 8;
      const left = Math.max(8, Math.min(align === "start" ? r.left : r.right - width, max));
      el.style.top = `${r.bottom + window.scrollY + 8}px`;
      el.style.left = `${left + window.scrollX}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, portal, align, getTrigger]);

  // Foco inicial dentro del contenido.
  useEffect(() => {
    if (!open) return;
    const first = ref.current?.querySelector<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
    (first ?? ref.current)?.focus();
  }, [open]);

  // Escape y clic exterior. useEffectEvent lee siempre las props y el setOpen actuales sin ser
  // dependencia: los listeners se registran una vez por apertura, no en cada render del padre.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && closeOnEscape) setOpen(false, "escape");
  });
  const onPointer = useEffectEvent((e: PointerEvent) => {
    const target = e.target as Node;
    if (!closeOnOutside || ref.current?.contains(target) || getTrigger()?.contains(target)) return;
    setOpen(false, "outside");
  });
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => onKey(e);
    const pointer = (e: PointerEvent) => onPointer(e);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", pointer);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", pointer);
    };
  }, [open]);

  if (!open) return null;
  const node = (
    <div
      ref={ref}
      id={ctx.contentId}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className={`z-50 w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-surface p-4 text-sm text-foreground shadow-lg outline-none ${
        portal ? "absolute" : `absolute top-full mt-2 ${align === "start" ? "left-0" : "right-0"}`
      }`}
    >
      {children}
    </div>
  );
  return portal ? createPortal(node, document.body) : node;
}

function Close({ children }: { children: ReactNode }) {
  const ctx = usePopover("Close");
  return (
    <button
      type="button"
      onClick={() => ctx.setOpen(false, "close-button")}
      className="inline-flex min-h-9 items-center rounded-full border border-border-strong px-3 text-xs text-foreground hover:bg-surface-2"
    >
      {children}
    </button>
  );
}

export const Popover = { Root, Trigger, Content, Close };
