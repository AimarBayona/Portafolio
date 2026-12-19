import type { LabOnboardingPrefs } from "@portfolio/onboarding";
import type { TourEditorElement } from "@portfolio/onboarding/editor";
import { useEffect, useRef, useState } from "react";
import { LAB } from "../manifest";
import { Sheet } from "../Sheet";
import { LAB_TOURS } from "../tours";
import { DEFAULT_PREFS, engine, getPrefs, setPrefs } from "./store";

/**
 * Editor del onboarding (<pf-tour-editor>, compartido entre laboratorios). Cada cambio se
 * guarda al instante en las preferencias de React; «Probar en el laboratorio» cierra el
 * editor e inicia el recorrido elegido con la configuración resultante.
 */
export function EditorDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const container = host.current;
    if (!open || !container) return;
    // El editor se descarga sólo al abrirlo: no pesa en la carga inicial del laboratorio.
    let el: TourEditorElement | null = null;
    let cancelled = false;
    const onChange = (e: Event) => setPrefs((e as CustomEvent<LabOnboardingPrefs>).detail);
    const onTry = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      onClose();
      // Tras cerrar el diálogo (el foco vuelve a la página) para que el recorrido tome el foco.
      requestAnimationFrame(() => engine.restart(id));
    };
    import("@portfolio/onboarding/editor")
      .then(({ defineTourEditorElement, EDITOR_TAG }) => {
        if (cancelled) return;
        defineTourEditorElement();
        el = document.createElement(EDITOR_TAG) as TourEditorElement;
    el.labName = LAB.short;
    el.defaults = DEFAULT_PREFS;
    el.prefs = getPrefs();
        el.tours = LAB_TOURS;
        el.addEventListener("editor-change", onChange);
        el.addEventListener("editor-try", onTry);
        container.append(el);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
      setStatus("loading");
      el?.removeEventListener("editor-change", onChange);
      el?.removeEventListener("editor-try", onTry);
      el?.remove();
    };
  }, [open, onClose]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="full"
      title="Editor del onboarding"
      description="Plantilla, apariencia y pasos de los recorridos de este laboratorio. Los cambios se guardan al momento y sólo afectan a React; la vista previa es el mismo componente que verá el visitante."
    >
      {status === "failed" ? (
        <p role="alert" className="lab-note">
          No se pudo cargar el editor (¿sin conexión?). Cierra y vuelve a abrirlo para reintentar.
        </p>
      ) : null}
      {status === "loading" ? (
        <div role="status" className="grid gap-3">
          <div className="pf-skeleton h-10 w-1/2" />
          <div className="pf-skeleton h-72" />
          <span className="pf-sr-only">Cargando el editor…</span>
        </div>
      ) : null}
      {/* Contenedor sin hijos de React: aquí vive el <pf-tour-editor>. */}
      <div ref={host} data-testid="tour-editor" />
    </Sheet>
  );
}
