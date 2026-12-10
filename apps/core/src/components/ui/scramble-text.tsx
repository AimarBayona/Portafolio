"use client";

import { useCallback, useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/{}[]=+*#";

type ScrambleTextProps = {
  text: string;
  className?: string;
  /** Duración total de la resolución (ms). */
  duration?: number;
  /** Retardo antes de la primera ejecución (ms). */
  delay?: number;
  /** Vuelve a ejecutarse al pasar el cursor o enfocar (sólo punteros finos). */
  replayOnHover?: boolean;
};

/**
 * Texto con efecto scramble → reveal.
 *
 * - Sin desplazamiento de layout: cada carácter reserva su ancho con el glifo final
 *   (invisible) y el glifo aleatorio se pinta encima, centrado y en posición absoluta.
 * - Sin re-renders: el bucle escribe `textContent` en los nodos por ref dentro de rAF.
 * - El HTML del servidor ya contiene el texto final (LCP y sin JS intactos).
 * - Accesible: los lectores de pantalla leen el texto real una sola vez; la capa animada es
 *   `aria-hidden`. Con `prefers-reduced-motion: reduce` no se anima nunca.
 */
export function ScrambleText({ text, className = "", duration = 900, delay = 0, replayOnHover = true }: ScrambleTextProps) {
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const frame = useRef(0);
  const running = useRef(false);

  const run = useCallback(() => {
    if (running.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    running.current = true;
    const chars = [...text];
    // Cada posición se resuelve en orden, con un pequeño solape entre caracteres.
    const settleAt = chars.map((_, i) => (duration * 0.35) + (duration * 0.65 * i) / Math.max(1, chars.length - 1));
    let start = 0;
    let lastSwap = 0;

    const tick = (now: number) => {
      if (!start) start = now;
      const elapsed = now - start;
      // Cambia glifos ~cada 45 ms: rápido para leerse como "procesando", lento para no parpadear.
      const swap = now - lastSwap > 45;
      if (swap) lastSwap = now;
      let done = true;
      chars.forEach((ch, i) => {
        const node = charRefs.current[i];
        if (!node) return;
        if (ch === " " || elapsed >= settleAt[i]!) {
          if (node.textContent !== ch) node.textContent = ch;
          node.dataset["state"] = "settled";
          return;
        }
        done = false;
        if (swap) {
          node.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;
          node.dataset["state"] = "scrambling";
        }
      });
      if (done) {
        running.current = false;
        frame.current = 0;
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [text, duration]);

  useEffect(() => {
    const nodes = charRefs.current;
    const id = window.setTimeout(run, delay);
    return () => {
      window.clearTimeout(id);
      if (frame.current) cancelAnimationFrame(frame.current);
      running.current = false;
      // Estado final garantizado si el efecto se limpia a mitad de la animación.
      [...text].forEach((ch, i) => {
        const node = nodes[i];
        if (node) node.textContent = ch;
      });
    };
  }, [run, delay, text]);

  const onPointerEnter = useCallback(
    (e: React.PointerEvent) => {
      if (replayOnHover && e.pointerType === "mouse") run();
    },
    [replayOnHover, run],
  );

  return (
    <span className={`scramble ${className}`} onPointerEnter={onPointerEnter}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((ch, i) =>
          ch === " " ? (
            " "
          ) : (
            <span key={i} className="relative inline-block">
              <span className="invisible">{ch}</span>
              <span
                ref={(el) => {
                  charRefs.current[i] = el;
                }}
                data-state="settled"
                className="scramble-char absolute inset-0 text-center"
              >
                {ch}
              </span>
            </span>
          ),
        )}
      </span>
    </span>
  );
}
