"use client";

import { decorativeEffectsOff } from "@/lib/motion";
import { Children, cloneElement, isValidElement, useCallback, useEffect, useRef, type ReactElement, type ReactNode } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/{}[]=+*#";

type ScrambleProps = {
  children: ReactNode;
  className?: string;
  /** Duración total de la resolución (ms). */
  duration?: number;
  /** Retardo antes de la primera ejecución (ms). */
  delay?: number;
  /** `mount`: al montar (títulos de página). `view`: la primera vez que entra en pantalla. */
  trigger?: "mount" | "view";
  /** Vuelve a ejecutarse al pasar el ratón (sólo punteros finos). */
  replayOnHover?: boolean;
};

/**
 * Parte cada palabra en caracteres. El carácter real sigue siendo texto del documento (SEO y
 * lectores de pantalla lo leen igual, sin duplicados); la capa `sc-o`, `aria-hidden` y en
 * posición absoluta, pinta el glifo aleatorio mientras el real está transparente. Las palabras
 * no se parten (`nowrap`), y como cada carácter conserva su glifo, no hay desplazamiento.
 */
function splitText(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\s+)/).map((word, w) => {
    if (!word) return null;
    if (/^\s+$/.test(word)) return word;
    return (
      <span key={`${keyPrefix}-${w}`} className="whitespace-nowrap">
        {[...word].map((ch, i) => (
          <span key={i} className="sc relative" data-c={ch}>
            {ch}
            <span aria-hidden="true" className="sc-o" />
          </span>
        ))}
      </span>
    );
  });
}

function transform(node: ReactNode, key: string): ReactNode {
  if (typeof node === "string") return splitText(node, key);
  if (typeof node === "number") return splitText(String(node), key);
  if (isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined) {
    return cloneElement(node as ReactElement<{ children?: ReactNode }>, undefined, Children.map(node.props.children, (c, i) => transform(c, `${key}.${i}`)));
  }
  return node;
}

/**
 * Efecto scramble → reveal para títulos, sobre cualquier contenido (texto, <em>, etc.).
 * - Sin re-renders: el bucle escribe en la capa superpuesta dentro de rAF.
 * - El HTML del servidor contiene el texto final: LCP, SEO y sin JS intactos.
 * - Con `prefers-reduced-motion: reduce` no se anima nunca.
 */
export function Scramble({ children, className = "", duration = 900, delay = 0, trigger = "mount", replayOnHover = true }: ScrambleProps) {
  const root = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const running = useRef(false);

  const settleAll = useCallback(() => {
    root.current?.querySelectorAll<HTMLElement>(".sc").forEach((el) => {
      delete el.dataset["s"];
      el.lastElementChild!.textContent = "";
    });
  }, []);

  const run = useCallback(() => {
    const el = root.current;
    if (!el || running.current) return;
    if (decorativeEffectsOff()) return;
    const chars = [...el.querySelectorAll<HTMLElement>(".sc")];
    if (!chars.length) return;
    running.current = true;
    // Resolución de izquierda a derecha con solape: se lee como "decodificando".
    const settleAt = chars.map((_, i) => duration * 0.3 + (duration * 0.7 * i) / Math.max(1, chars.length - 1));
    let start = 0;
    let lastSwap = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const elapsed = now - start;
      const swap = now - lastSwap > 50;
      if (swap) lastSwap = now;
      let done = true;
      chars.forEach((c, i) => {
        const overlay = c.lastElementChild!;
        if (elapsed >= settleAt[i]!) {
          if (c.dataset["s"]) {
            delete c.dataset["s"];
            overlay.textContent = "";
          }
          return;
        }
        done = false;
        if (swap) {
          c.dataset["s"] = "1";
          overlay.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;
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
  }, [duration]);

  useEffect(() => {
    const el = root.current;
    let timer = 0;
    let io: IntersectionObserver | undefined;
    if (trigger === "mount") timer = window.setTimeout(run, delay);
    else if (el) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          io?.disconnect();
          timer = window.setTimeout(run, delay);
        },
        { threshold: 0.6 },
      );
      io.observe(el);
    }
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
      if (frame.current) cancelAnimationFrame(frame.current);
      running.current = false;
      settleAll(); // estado final garantizado si se limpia a mitad de la animación
    };
  }, [run, delay, trigger, settleAll]);

  return (
    <span ref={root} className={className} onPointerEnter={(e) => replayOnHover && e.pointerType === "mouse" && run()}>
      {transform(children, "s")}
    </span>
  );
}

/** Compatibilidad: texto plano (hero). */
export function ScrambleText({ text, ...rest }: Omit<ScrambleProps, "children"> & { text: string }) {
  return <Scramble {...rest}>{text}</Scramble>;
}
