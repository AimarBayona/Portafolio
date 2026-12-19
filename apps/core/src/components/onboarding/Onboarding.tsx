"use client";

import { createOnboardingEngine, serializeProgress, TOURS, type OnboardingEngine, type OnboardingState } from "@portfolio/onboarding";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

const STORAGE_KEY = "portfolio-onboarding";
/** `/?recorridos` vuelve a mostrar la invitación aunque se haya cerrado antes. */
export const TOURS_PARAM = "recorridos";

let engine: OnboardingEngine | null = null;
function getEngine(): OnboardingEngine {
  engine ??= createOnboardingEngine(
    TOURS,
    {
      load: () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
      save: (p) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeProgress(p))),
    },
    () => ({ viewportWidth: window.innerWidth }),
  );
  return engine;
}

const SERVER_STATE: OnboardingState = { active: null, completed: [], dismissed: true, paused: {} };
const subscribe = (l: () => void) => getEngine().subscribe(l);
const getState = () => getEngine().getState();
const getServerState = () => SERVER_STATE;

type Box = { top: number; left: number; width: number; height: number } | null;

/**
 * Adaptador React del motor de recorridos (`@portfolio/onboarding`). No bloquea la página:
 * la invitación es una tarjeta descartable y el recorrido, un diálogo no modal.
 */
export function Onboarding() {
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  const pathname = usePathname();
  // `?recorridos` reabre la invitación (enlace de la navegación secundaria). Requiere <Suspense> en el layout.
  const reopened = useSearchParams().has(TOURS_PARAM);

  if (state.active) return <TourStepView />;
  if (pathname === "/" && (!state.dismissed || reopened)) return <Invitation completed={state.completed} onClose={clearParam} />;
  return null;
}

/** Quita `?recorridos` de la URL (Next sincroniza useSearchParams con replaceState). */
function clearParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(TOURS_PARAM)) return;
  url.searchParams.delete(TOURS_PARAM);
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

function Invitation({ completed, onClose }: { completed: string[]; onClose: () => void }) {
  const close = () => {
    getEngine().dismiss();
    onClose();
  };
  return (
    <aside aria-labelledby="tour-invite-t" className="pf-enter fixed bottom-4 left-4 z-[var(--z-toast)] w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-border-strong bg-surface p-4 shadow-xl">
      <p id="tour-invite-t" className="text-sm font-semibold text-foreground">
        Explora a tu manera
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Recorre el portafolio libremente o sigue un recorrido guiado. Es opcional y puedes salir en cualquier momento.</p>
      <ul className="mt-3 grid gap-2">
        {TOURS.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => {
                onClose();
                getEngine().start(t.id);
              }}
              className="grid w-full gap-0.5 rounded-md border border-border px-3 py-2 text-left hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex items-center justify-between text-sm font-medium text-foreground">
                {t.title}
                <span className="text-xs font-normal text-subtle-foreground">
                  {t.minutes} min{completed.includes(t.id) ? " · hecho" : ""}
                </span>
              </span>
              <span className="text-xs text-muted-foreground">{t.description}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={close} className="mt-3 min-h-9 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
        Explorar libremente
      </button>
    </aside>
  );
}

function TourStepView() {
  const e = getEngine();
  const cur = e.currentStep();
  const router = useRouter();
  const pathname = usePathname();
  const [box, setBox] = useState<Box>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const route = cur?.step.route.split("#")[0] ?? "/";
  const onRoute = pathname === route;
  const target = cur?.step.target;
  const stepKey = cur ? `${cur.tour.id}:${cur.step.id}` : "";

  // Navega a la ruta del paso si hace falta.
  useEffect(() => {
    if (cur && !onRoute) router.push(route);
  }, [cur, onRoute, route, router]);

  // Localiza el elemento (puede tardar en montarse) y sigue su posición con scroll/resize.
  useEffect(() => {
    if (!onRoute) return;
    let el: Element | null = null;
    let tries = 0;
    let raf = 0;
    const measure = () => {
      if (!el) return setBox(null);
      const r = el.getBoundingClientRect();
      setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const find = () => {
      el = target ? document.querySelector(target) : null;
      if (!el && target && tries++ < 40) {
        raf = window.requestAnimationFrame(find);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      measure();
      headingRef.current?.focus();
    };
    raf = window.requestAnimationFrame(find);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [onRoute, target, stepKey]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && getEngine().skip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!cur) return null;
  const last = cur.index + 1 === cur.total;
  // Debajo del elemento si cabe; si no, encima; sin elemento, abajo al centro.
  const width = 320;
  const vw = typeof window === "undefined" ? 1024 : window.innerWidth;
  const vh = typeof window === "undefined" ? 768 : window.innerHeight;
  const style: CSSProperties = box
    ? {
        left: Math.min(Math.max(box.left, 12), Math.max(vw - width - 12, 12)),
        ...(box.top + box.height + 220 < vh ? { top: Math.max(box.top + box.height + 12, 12) } : { bottom: Math.max(vh - box.top + 12, 12) }),
      }
    : { left: "50%", bottom: 24, transform: "translateX(-50%)" };

  return (
    <>
      {box && onRoute ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[var(--z-toast)] rounded-lg ring-2 ring-ring ring-offset-2 ring-offset-background transition-all duration-200 motion-reduce:transition-none"
          style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: Math.min(box.height + 8, vh) }}
        />
      ) : null}
      <div role="dialog" aria-modal="false" aria-labelledby="tour-step-t" className="fixed z-[var(--z-toast)] rounded-lg border border-border-strong bg-surface p-4 shadow-xl" style={{ ...style, width: `min(${width}px, calc(100vw - 24px))` }}>
        <p className="text-[0.6875rem] text-subtle-foreground">
          {cur.tour.title} · paso {cur.index + 1} de {cur.total}
        </p>
        <h2 id="tour-step-t" ref={headingRef} tabIndex={-1} className="mt-1 text-base font-semibold text-foreground outline-none">
          {cur.step.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{onRoute ? cur.step.body : "Abriendo la sección…"}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => e.skip()} className="min-h-9 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Salir del recorrido
          </button>
          <span className="flex gap-1">
            <button type="button" disabled={cur.index === 0} onClick={() => e.prev()} className="min-h-9 rounded-full border border-border-strong px-3 text-xs disabled:opacity-40">
              Anterior
            </button>
            <button type="button" onClick={() => e.next()} className="min-h-9 rounded-full bg-surface-inverse px-3 text-xs text-inverse-foreground">
              {last ? "Terminar" : "Siguiente"}
            </button>
          </span>
        </div>
      </div>
    </>
  );
}
