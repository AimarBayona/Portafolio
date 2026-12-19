"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { FRAME_META, type PortfolioAppId } from "@portfolio/contracts";
import { isUnder } from "@/config/site";

/** Los cuatro laboratorios, en el orden del portafolio. Textos de FRAME_META (fuente única). */
export const LAB_IDS = ["react", "angular", "vue", "svelte"] as const satisfies readonly PortfolioAppId[];
export const LAB_HREFS: readonly string[] = ["/lab", ...LAB_IDS.map((id) => `/lab/${id}`)];

/**
 * «Laboratorios» en la cabecera: patrón de divulgación (botón + lista de enlaces), no un menú
 * ARIA, porque son enlaces de navegación. Escape o un clic fuera lo cierran; al navegar, también.
 * No conoce nada interno de los laboratorios: sólo enlaza a su página en el host.
 */
export function LabsMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const active = LAB_HREFS.some((h) => isUnder(pathname, h));

  // Cerrar al cambiar de ruta (ajuste de estado durante el render, sin efecto).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div ref={root} className="relative" data-component="LabsMenu · components/layout/LabsMenu.tsx">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className={`nav-link group/nav relative inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-sm transition-colors duration-200 xl:px-3 ${
          active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Laboratorios
        <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 6 4 4 4-4" />
        </svg>
        <span
          aria-hidden="true"
          className={`absolute inset-x-3 bottom-1 h-px origin-center bg-primary-ink transition-transform duration-300 ease-emphasized ${active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-50"}`}
        />
      </button>
      <div
        id={id}
        hidden={!open}
        className="pf-enter absolute left-1/2 top-full z-[var(--z-overlay)] mt-2 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 rounded-lg border border-border bg-surface p-2 shadow-lg"
      >
        <ul className="grid gap-0.5">
          {LAB_IDS.map((lab) => {
            const href = `/lab/${lab}`;
            const meta = FRAME_META[lab];
            const here = isUnder(pathname, href);
            return (
              <li key={lab}>
                <Link
                  href={href}
                  aria-current={here ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center gap-3 rounded-md px-3 py-2 ${here ? "bg-surface-2" : "hover:bg-surface-2"}`}
                >
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--brand-${lab})` }} />
                  <span className="grid min-w-0">
                    <span className="text-sm font-medium text-foreground">
                      {meta.label} <span className="font-mono text-xs text-subtle-foreground">{meta.version}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">{meta.tagline}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/lab"
          aria-current={pathname === "/lab" ? "page" : undefined}
          onClick={() => setOpen(false)}
          className="mt-1 flex min-h-10 items-center justify-between gap-2 rounded-md border-t border-border px-3 pt-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Los cuatro laboratorios y su protocolo
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
