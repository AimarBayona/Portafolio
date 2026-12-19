import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * Diálogo modal del shell sobre `<dialog>` nativo: atrapa el foco, cierra con Escape o con un
 * clic en el fondo y devuelve el foco a quien lo abrió. `side` decide la forma: panel lateral
 * (configuración), centrado (recorridos) o casi pantalla completa (editor).
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  side = "right",
  children,
  footer,
  id,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  side?: "right" | "center" | "full";
  children: ReactNode;
  footer?: ReactNode;
  id?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const uid = useId();
  // Cierre pedido por el padre (p. ej. al pasar de Configuración al editor): no se notifica ni
  // se devuelve el foco, o el padre recibiría un onClose tardío que anularía el diálogo siguiente.
  const closedByParent = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      closedByParent.current = true;
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={`${uid}-title`}
      aria-describedby={description ? `${uid}-desc` : undefined}
      onClose={() => {
        if (closedByParent.current) {
          closedByParent.current = false;
          return;
        }
        onClose();
        opener.current?.focus({ preventScroll: true });
      }}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      data-side={side}
      className="lab-sheet bg-background p-0 text-foreground"
    >
      {/* El contenido sólo existe mientras está abierto: nada oculto que mantener ni recorrer. */}
      {open ? (
        <div className="flex h-full min-h-0 flex-col">
          <header className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="grid min-w-0 flex-1 gap-1">
              <h2
                id={`${uid}-title`}
                className="text-lg font-semibold leading-tight"
              >
                {title}
              </h2>
              {description ? (
                <div
                  id={`${uid}-desc`}
                  className="text-sm text-muted-foreground"
                >
                  {description}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground focus-visible:outline-2"
            >
              <Icon name="close" />
              <span className="pf-sr-only">Cerrar</span>
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            {children}
          </div>
          {footer ? (
            <footer className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3">
              {footer}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
