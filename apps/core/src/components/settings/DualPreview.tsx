"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PREVIEW_THEME_PARAM } from "@/components/theme/ThemeProvider";

/** Viewport virtual de la laptop: el documento interno resuelve sus media queries con este ancho. */
const VIEWPORT = { width: 1280, height: 800 };

const ROUTES = [
  { path: "/", label: "Inicio" },
  { path: "/projects", label: "Proyectos" },
  { path: "/engineering", label: "Ingeniería" },
  { path: "/cv", label: "CV" },
] as const;

type Mode = "light" | "dark";

/**
 * Comparador claro/oscuro. Dos iframes del propio sitio, cada uno con su modo fijado por
 * `?preview-theme=`; el resto de la configuración (layout, paleta, densidad, tipografía…) la
 * leen del mismo localStorage que esta página y se actualizan con el evento `storage`, así que
 * cada cambio en los controles se ve a la vez en ambas pantallas, sin recargar.
 *
 * Bajo demanda: son dos copias completas del sitio, así que no se cargan hasta que el visitante
 * las pide, y la segunda espera a que termine la primera (nunca compiten entre sí ni con la
 * página). "Detener" las descarga y libera su memoria.
 */
export function DualPreview() {
  const id = useId();
  const [route, setRoute] = useState<string>(ROUTES[0].path);
  const [active, setActive] = useState(false);
  const [lightReady, setLightReady] = useState(false);
  return (
    <section aria-labelledby={`${id}-t`} className="rounded-xl border border-border bg-surface-2/50 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id={`${id}-t`} className="text-xl font-semibold text-foreground">
            Vista previa en vivo
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">La misma configuración en modo claro y oscuro, a la vez. Es el sitio real a 1280 × 800 px, no una captura.</p>
        </div>
        {active ? (
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-foreground">Página</span>
              <select value={route} onChange={(e) => {
                  setRoute(e.target.value);
                  setLightReady(false);
                }} className="min-h-10 rounded-md border border-border-strong bg-background px-3 text-foreground">
                {ROUTES.map((r) => (
                  <option key={r.path} value={r.path}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setActive(false);
                setLightReady(false);
              }}
              className="min-h-10 rounded-md border border-border-strong px-3 text-sm text-foreground hover:bg-surface"
            >
              Detener
            </button>
          </div>
        ) : null}
      </div>
      {active ? (
        <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-6">
          <Laptop mode="light" route={route} enabled onReady={() => setLightReady(true)} />
          <Laptop mode="dark" route={route} enabled={lightReady} />
        </div>
      ) : (
        <div className="mt-6 grid place-items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-10 text-center">
          <p className="max-w-md text-sm text-muted-foreground">Carga dos copias del sitio a 1280 × 800 px. Sólo se activa cuando la pides, para que esta página siga ágil.</p>
          <button type="button" onClick={() => setActive(true)} className="min-h-11 rounded-md bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground">
            Cargar vista previa
          </button>
        </div>
      )}
    </section>
  );
}

function Laptop({ mode, route, enabled, onReady }: { mode: Mode; route: string; enabled: boolean; onReady?: () => void }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const src = `${route}?${PREVIEW_THEME_PARAM}=${mode}`;
  const label = mode === "light" ? "Modo claro" : "Modo oscuro";

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / VIEWPORT.width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const loading = loadedSrc !== src;

  return (
    <figure className="min-w-0">
      <div className="rounded-t-xl border border-b-0 border-border-strong bg-surface-inverse p-[2.2%] pb-[2.6%] shadow-md">
        <div ref={screenRef} className="relative overflow-hidden rounded-[3px] bg-background" style={{ aspectRatio: `${VIEWPORT.width} / ${VIEWPORT.height}` }}>
          {/* inert: la vista previa no recibe foco ni clics; los controles están fuera. */}
          <div inert className="absolute left-0 top-0 origin-top-left" style={{ width: VIEWPORT.width, height: VIEWPORT.height, transform: `scale(${scale})` }}>
            {scale > 0 && enabled ? (
              <iframe
                key={src}
                src={src}
                title={`Vista previa: ${label}`}
                tabIndex={-1}
                onLoad={() => {
                  setLoadedSrc(src);
                  onReady?.();
                }}
                className={`block size-full border-0 transition-opacity duration-300 ${loading ? "opacity-0" : "opacity-100"}`}
              />
            ) : null}
          </div>
          {loading ? (
            <div aria-hidden="true" className="absolute inset-0 grid content-start gap-2 p-[4%]">
              <div className="skeleton h-3 w-1/4 rounded-sm" />
              <div className="skeleton h-6 w-2/3 rounded-sm" />
              <div className="skeleton h-3 w-1/2 rounded-sm" />
              <div className="skeleton mt-3 h-20 rounded-md" />
            </div>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="mx-[-3%] h-3 rounded-b-lg border border-border-strong bg-border-strong/60" />
      <figcaption className="mt-3 flex items-center justify-center gap-2 text-sm text-foreground">
        <span aria-hidden="true" className={`size-3 rounded-full border border-border-strong ${mode === "light" ? "bg-[#f7f4ee]" : "bg-[#151515]"}`} />
        {label}
        <span className="sr-only">{loading ? " (cargando)" : ""}</span>
      </figcaption>
    </figure>
  );
}
