"use client";

import { useEffect } from "react";

/**
 * Un único listener delegado para todos los `.spotlight` de la página: fija `--mx/--my`
 * (posición del puntero relativa a la tarjeta) como mucho una vez por frame. Sólo ratón:
 * en táctil no hay hover que iluminar. Sin estado de React ni re-renders.
 */
export function PointerSpotlight() {
  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;
    const update = () => {
      frame = 0;
      const e = last;
      const card = e?.target instanceof Element ? e.target.closest<HTMLElement>(".spotlight") : null;
      if (!e || !card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty("--my", `${Math.round(e.clientY - rect.top)}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || document.documentElement.dataset["effects"] === "none") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
