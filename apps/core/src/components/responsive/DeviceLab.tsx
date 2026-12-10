"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { activeBreakpoint, aspectLabel, clamp, DEVICES, LIMITS, orientationLabel, type Device, type DeviceCategory } from "./devices";

type Route = { path: string; label: string };

/** Bisel por categoría: radio (clase) y grosor en px (también entra en el cálculo de escala). */
const BEZEL: Record<DeviceCategory, { radius: string; px: number }> = {
  phone: { radius: "rounded-[1.75rem]", px: 8 },
  tablet: { radius: "rounded-[1.25rem]", px: 10 },
  laptop: { radius: "rounded-lg", px: 6 },
  desktop: { radius: "rounded-md", px: 4 },
  tv: { radius: "rounded-sm", px: 4 },
};
const STAGE_PAD = 16;

const STAGE_MAX_HEIGHT = 0.72; // fracción del alto de la ventana disponible para el escenario

/**
 * Laboratorio de dispositivos. El iframe recibe el ancho y alto CSS reales del dispositivo
 * (el documento interno resuelve sus media queries con ese viewport) y después se escala con
 * `transform` para caber en el escenario: lo que se ve es el layout real, no una captura.
 * Cambiar el tamaño no recarga el documento: se observa el reflujo en vivo.
 */
export function DeviceLab({ routes }: { routes: Route[] }) {
  const ids = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const [deviceId, setDeviceId] = useState<string>("phone");
  const [size, setSize] = useState({ width: 390, height: 844 });
  const [route, setRoute] = useState(routes[0]!.path);
  const [stage, setStage] = useState<{ width: number; height: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const drag = useRef<{ x: number; y: number; w: number; h: number; scale: number } | null>(null);

  const device: Device | undefined = DEVICES.find((d) => d.id === deviceId);
  const category: DeviceCategory = device?.category ?? (size.width < 640 ? "phone" : size.width < 1024 ? "tablet" : size.width < 1600 ? "laptop" : "desktop");

  // Medición del escenario: ResizeObserver (sin listeners de scroll ni lecturas en cada frame).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setStage({ width: el.clientWidth, height: Math.max(320, window.innerHeight * STAGE_MAX_HEIGHT) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const bezel = BEZEL[category];
  const pad = STAGE_PAD + bezel.px;
  const scale = stage ? Math.max(0.05, Math.min(1, (stage.width - pad * 2) / size.width, (stage.height - pad * 2) / size.height)) : 0;

  const selectDevice = (d: Device) => {
    setDeviceId(d.id);
    setSize({ width: d.width, height: d.height });
  };

  const setCustom = useCallback((next: { width?: number; height?: number }) => {
    setDeviceId("custom");
    setSize((s) => ({
      width: clamp(next.width ?? s.width, LIMITS.minWidth, LIMITS.maxWidth),
      height: clamp(next.height ?? s.height, LIMITS.minHeight, LIMITS.maxHeight),
    }));
  }, []);

  const rotate = () => {
    const width = clamp(size.height, LIMITS.minWidth, LIMITS.maxWidth);
    const height = clamp(size.width, LIMITS.minHeight, LIMITS.maxHeight);
    const match = DEVICES.find((d) => d.width === width && d.height === height);
    setDeviceId(match?.id ?? "custom");
    setSize({ width, height });
  };

  // Redimensionador: arrastre con captura de puntero (px de pantalla → px del dispositivo).
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, w: size.width, h: size.height, scale: scale || 1 };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    setCustom({ width: d.w + (e.clientX - d.x) / d.scale, height: d.h + (e.clientY - d.y) / d.scale });
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onHandleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 100 : 10;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!delta) return;
    e.preventDefault();
    setCustom({ width: size.width + delta[0]!, height: size.height + delta[1]! });
  };

  const changeRoute = (path: string) => {
    setRoute(path);
    setLoading(true);
    setFailed(false);
  };

  const bp = activeBreakpoint(size.width);
  const frameW = Math.round(size.width * scale);
  const frameH = Math.round(size.height * scale);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[19rem_minmax(0,1fr)]">
      {/* Controles */}
      <div className="grid min-w-0 content-start gap-6">
        <fieldset className="min-w-0">
          <legend className="eyebrow">Dispositivo</legend>
          <div className="-mx-[var(--container-pad)] mt-3 flex gap-2 overflow-x-auto px-[var(--container-pad)] pb-1 xl:mx-0 xl:grid xl:overflow-visible xl:px-0">
            {DEVICES.map((d) => {
              const checked = d.id === deviceId;
              return (
                <label
                  key={d.id}
                  className={`relative flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                    checked ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border bg-surface text-foreground hover:border-border-strong"
                  }`}
                >
                  <input type="radio" name={`${ids}-device`} checked={checked} onChange={() => selectDevice(d)} className="sr-only" />
                  <span className="whitespace-nowrap font-medium">{d.name}</span>
                  <span className={`whitespace-nowrap font-mono text-[0.6875rem] ${checked ? "opacity-80" : "text-muted-foreground"}`}>
                    {d.width}×{d.height}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="grid gap-4 rounded-lg border border-border bg-surface p-4">
          <legend className="sr-only">Tamaño personalizado</legend>
          <div className="flex items-center justify-between">
            <span className="eyebrow">Redimensionar</span>
            <button type="button" onClick={rotate} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v2.5h-2.5" />
              </svg>
              Rotar
            </button>
          </div>
          {(["width", "height"] as const).map((axis) => {
            const min = axis === "width" ? LIMITS.minWidth : LIMITS.minHeight;
            const max = axis === "width" ? LIMITS.maxWidth : LIMITS.maxHeight;
            const label = axis === "width" ? "Ancho" : "Alto";
            return (
              <div key={axis} className="grid gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`${ids}-${axis}-n`} className="text-sm text-foreground">{label}</label>
                  <span className="flex items-center gap-1">
                    <input
                      id={`${ids}-${axis}-n`}
                      type="number"
                      inputMode="numeric"
                      min={min}
                      max={max}
                      value={size[axis]}
                      onChange={(e) => e.target.value && setCustom({ [axis]: Number(e.target.value) })}
                      className="w-20 rounded-md border border-border-strong bg-background px-2 py-1 text-right font-mono text-sm text-foreground"
                    />
                    <span className="font-mono text-xs text-muted-foreground">px</span>
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={`${label} en píxeles`}
                  min={min}
                  max={max}
                  step={10}
                  value={size[axis]}
                  onChange={(e) => setCustom({ [axis]: Number(e.target.value) })}
                  className="w-full accent-[var(--color-primary-ink)]"
                />
                <span className="flex justify-between font-mono text-[0.625rem] text-subtle-foreground">
                  <span>{min}</span>
                  <span>{max}</span>
                </span>
              </div>
            );
          })}
        </fieldset>

        <div className="grid gap-1.5">
          <label htmlFor={`${ids}-route`} className="eyebrow">Página</label>
          <select
            id={`${ids}-route`}
            value={route}
            onChange={(e) => changeRoute(e.target.value)}
            className="min-h-11 rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground"
          >
            {routes.map((r) => (
              <option key={r.path} value={r.path}>{r.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Escenario */}
      <div className="min-w-0">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-t-lg border border-b-0 border-border bg-border sm:grid-cols-5" aria-live="polite">
          {[
            { k: "Dispositivo", v: device?.name ?? "Personalizado" },
            { k: "Resolución", v: `${size.width} × ${size.height} px` },
            { k: "Orientación", v: orientationLabel(size.width, size.height) },
            { k: "Proporción", v: aspectLabel(size.width, size.height) },
            { k: "Breakpoint", v: `${bp} · escala ${Math.round(scale * 100)} %` },
          ].map((item) => (
            <div key={item.k} className="bg-surface px-3 py-2.5 last:col-span-2 sm:last:col-span-1">
              <dt className="font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">{item.k}</dt>
              <dd className="mt-0.5 truncate font-mono text-sm text-foreground">{item.v}</dd>
            </div>
          ))}
        </dl>
        <div
          ref={stageRef}
          className="relative grid place-items-center overflow-hidden rounded-b-lg border border-border bg-surface-2"
          style={{ minHeight: stage ? Math.min(stage.height, frameH + pad * 2 + 24) : 420 }}
        >
          {stage ? (
            <div className="relative my-3" style={{ width: frameW + bezel.px * 2, height: frameH + bezel.px * 2 }}>
              <div className={`h-full w-full bg-surface-inverse shadow-lg transition-[border-radius] duration-300 ${bezel.radius}`} style={{ padding: bezel.px }}>
                <div className="relative overflow-hidden rounded-[inherit] bg-background" style={{ width: frameW, height: frameH }}>
                  {!failed ? (
                    <iframe
                      key={route}
                      src={route}
                      title={`Vista previa de ${routes.find((r) => r.path === route)?.label ?? route} a ${size.width}×${size.height} px`}
                      onLoad={() => setLoading(false)}
                      onError={() => setFailed(true)}
                      sandbox="allow-scripts allow-same-origin allow-forms"
                      className="absolute left-0 top-0 origin-top-left border-0 bg-background"
                      style={{ width: size.width, height: size.height, transform: `scale(${scale})` }}
                    />
                  ) : (
                    <div role="alert" className="grid h-full place-content-center p-4 text-center text-sm text-muted-foreground">
                      No se pudo cargar la vista previa.
                      <button type="button" onClick={() => changeRoute(route)} className="mt-2 underline">Reintentar</button>
                    </div>
                  )}
                  {loading && !failed ? (
                    <div aria-hidden="true" className="absolute inset-0 grid content-start gap-3 bg-background p-[6%]">
                      <div className="skeleton h-[4%] w-1/3 rounded-sm" />
                      <div className="skeleton h-[9%] w-3/4 rounded-md" />
                      <div className="skeleton h-[4%] w-2/3 rounded-sm" />
                      <div className="skeleton mt-4 h-[30%] rounded-lg" />
                    </div>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Redimensionar: ${size.width} por ${size.height} píxeles. Flechas para ajustar, Mayús para pasos de 100`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onHandleKey}
                className="absolute -bottom-3 -right-3 grid size-9 cursor-nwse-resize touch-none place-items-center rounded-full border border-border-strong bg-surface text-foreground shadow-md transition-transform hover:scale-110"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
                  <path d="M14 6 6 14M14 10l-4 4" />
                </svg>
              </button>
            </div>
          ) : (
            <div aria-hidden="true" className="skeleton m-6 h-80 w-48 rounded-[1.75rem]" />
          )}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          El documento incrustado recibe un viewport de {size.width}×{size.height} px y aplica sus propias media queries; la reducción a escala sólo afecta a cómo se
          muestra aquí. Arrastra el control de la esquina o usa las flechas sobre él.
        </p>
      </div>
    </div>
  );
}
