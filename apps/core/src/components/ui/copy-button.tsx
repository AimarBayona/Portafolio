"use client";

import { useEffect, useRef, useState } from "react";

type State = "idle" | "copied" | "error";

/** Copia texto al portapapeles con feedback visual y anuncio para lectores de pantalla. */
export function CopyButton({ text, label = "Copiar código", what = "Código", className = "" }: { text: string; label?: string; /** Qué se copia, para el anuncio accesible. */ what?: string; className?: string }) {
  const [state, setState] = useState<State>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      // Contexto no seguro o permiso denegado: se informa en lugar de fallar en silencio.
      setState("error");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={label}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-[0.6875rem] transition-[border-color,color,background-color,transform] duration-150 active:scale-95 ${className} ${
          state === "copied" ? "border-success/50 text-success" : state === "error" ? "border-danger/50 text-danger" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground"
        }`}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          {state === "copied" ? <path d="M3 8.5 6.5 12 13 4.5" /> : <path d="M5.5 5.5V3.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M3.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z" />}
        </svg>
        <span aria-hidden="true">{state === "copied" ? "Copiado" : state === "error" ? "No disponible" : "Copiar"}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? `${what} copiado al portapapeles` : state === "error" ? `No se pudo copiar: ${what.toLowerCase()}` : ""}
      </span>
    </>
  );
}
