"use client";

import { useEffect, useRef, type ElementType, type HTMLAttributes, type ReactNode } from "react";

type RevealProps = HTMLAttributes<HTMLElement> & { children: ReactNode; as?: ElementType; delay?: number };

/**
 * Entrada progresiva con IntersectionObserver (sin listeners de scroll ni lecturas de layout).
 * Sólo anima opacity/transform; sin JS o con reduced-motion el contenido es visible de inicio.
 * Reenvía el resto de atributos (id, aria-*, role…) al elemento renderizado.
 */
export function Reveal({ children, as: Tag = "div", className = "", delay = 0, style, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.dataset["visible"] = "";
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset["visible"] = "";
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`reveal ${className}`} style={delay ? { ...style, transitionDelay: `${delay}ms` } : style} {...rest}>
      {children}
    </Tag>
  );
}
