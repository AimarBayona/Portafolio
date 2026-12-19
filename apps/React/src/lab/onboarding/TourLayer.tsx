import { resolveAppearance, type Tour } from "@portfolio/onboarding";
import { defineTourElement, TOUR_TAG, type TourElement } from "@portfolio/onboarding/renderer";
import { useEffect, useRef, useState } from "react";
import { useHost } from "../../host/context";
import { Icon } from "../icons";
import { navigate } from "../router";
import { INTRO_TOUR } from "../tours";
import { engine, useOnboardingPrefs, useOnboardingState } from "./store";

type Notice = { kind: "paused" | "done"; tour: Tour } | null;

/**
 * Une el motor de recorridos con la navegación del laboratorio:
 * - lleva al visitante a la ruta de cada paso (el renderizador espera a que aparezca su elemento);
 * - si el visitante navega por su cuenta a otra ruta, el recorrido se pausa (no se pierde);
 * - ofrece el recorrido inicial en la primera visita sin bloquear nada.
 */
export function TourLayer({ canonical, onOpenTours }: { canonical: string; onOpenTours: () => void }) {
  const state = useOnboardingState();
  const prefs = useOnboardingPrefs();
  const { reportInteraction, embedded } = useHost();
  const element = useRef<TourElement | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const current = state.active ? engine.currentStep() : null;
  const stepKey = current ? `${current.tour.id}:${current.index}:${current.step.route}` : "";
  const onRoute = current !== null && current.step.route === canonical;

  // Un único <pf-tour> en el documento durante toda la vida del laboratorio.
  useEffect(() => {
    defineTourElement();
    const el = document.createElement(TOUR_TAG) as TourElement;
    el.dataset["testid"] = "tour";
    document.body.append(el);
    element.current = el;
    const handlers: [string, (e: Event) => void][] = [
      ["tour-next", () => {
        const before = engine.currentStep();
        engine.next();
        if (before && !engine.getState().active) {
          setNotice({ kind: "done", tour: before.tour });
          reportInteraction("tour-complete", before.tour.id);
        }
      }],
      ["tour-prev", () => engine.prev()],
      ["tour-goto", (e) => engine.goTo((e as CustomEvent<number>).detail)],
      ["tour-close", () => {
        const before = engine.currentStep();
        engine.pause();
        if (before) setNotice({ kind: "paused", tour: before.tour });
      }],
      ["tour-skip", () => {
        engine.skip();
        setNotice(null);
      }],
    ];
    handlers.forEach(([type, fn]) => el.addEventListener(type, fn));
    return () => {
      handlers.forEach(([type, fn]) => el.removeEventListener(type, fn));
      el.remove();
      element.current = null;
    };
  }, [reportInteraction]);

  // Dentro del portafolio el iframe puede quedar bajo el pliegue de la página del host: al
  // empezar (o continuar) un recorrido, que es una acción del visitante, se trae el laboratorio a
  // la vista. scrollIntoView se propaga a la página que contiene el iframe sin tocar el contrato.
  const activeId = state.active?.tourId ?? null;
  useEffect(() => {
    if (!embedded || !activeId) return;
    document.querySelector("header")?.scrollIntoView?.({ block: "start" });
  }, [embedded, activeId]);

  // Ir a la ruta del paso. La comparación es con la ruta canónica (la que muestra el laboratorio).
  const expected = useRef<string | null>(null);
  useEffect(() => {
    if (!current) {
      expected.current = null;
      return;
    }
    expected.current = current.step.route;
    if (current.step.route !== canonical) navigate(current.step.route);
    // Sólo al cambiar de paso: la navegación del visitante se trata en el efecto siguiente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  // El visitante se fue a otra ruta durante el recorrido: se pausa y se le ofrece continuar.
  useEffect(() => {
    if (!current || expected.current === null || canonical === expected.current) return;
    const tour = current.tour;
    engine.pause();
    setNotice({ kind: "paused", tour });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canonical]);

  // Vista del renderizador: sólo cuando la ruta del paso ya está en pantalla. Se compara por
  // contenido: reasignar la misma vista reconstruiría el progreso y movería el foco del teclado.
  const appearance = resolveAppearance(prefs.template, prefs.overrides[prefs.template]);
  const view =
    current && onRoute
      ? { tourTitle: current.tour.title, step: current.step, index: current.index, total: current.total, stepTitles: engine.tour(current.tour.id)?.steps.map((s) => s.title) ?? [] }
      : null;
  const viewKey = JSON.stringify(view);
  const appearanceKey = JSON.stringify(appearance);
  useEffect(() => {
    const el = element.current;
    if (!el) return;
    el.appearance = JSON.parse(appearanceKey);
    el.view = JSON.parse(viewKey);
  }, [viewKey, appearanceKey]);

  // Con un recorrido en curso no se muestran avisos (el de pausa reaparece si se vuelve a pausar).
  const visibleNotice = current ? null : notice;
  const showInvite = !state.dismissed && prefs.autoStart && !state.active && !visibleNotice;
  const intro = engine.tour(INTRO_TOUR);

  if (showInvite && intro) {
    return (
      <aside aria-labelledby="tour-invite-title" className={`lab-toast ${embedded ? "lab-toast-top" : ""}`} data-testid="tour-invite">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] text-[var(--color-brand-ink)]">
          <Icon name="compass" />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p id="tour-invite-title" className="text-sm font-semibold text-foreground">
            ¿Primera vez en el laboratorio?
          </p>
          <p className="text-[0.8125rem] text-muted-foreground">
            {intro.title}: {intro.steps.length} pasos, unos {intro.minutes} minutos. Puedes cerrarlo y continuar cuando quieras.
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className="lab-btn lab-btn-primary" onClick={() => engine.start(INTRO_TOUR)}>
              <Icon name="play" size={14} /> Empezar recorrido
            </button>
            <button type="button" className="lab-btn" onClick={() => engine.dismiss()}>
              Ahora no
            </button>
          </div>
        </div>
      </aside>
    );
  }

  if (visibleNotice) {
    const notice = visibleNotice;
    const paused = notice.kind === "paused";
    const step = engine.getState().paused[notice.tour.id];
    return (
      <aside aria-live="polite" className={`lab-toast ${embedded ? "lab-toast-top" : ""}`} data-testid="tour-notice">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-[var(--color-brand-ink)]">
          <Icon name={paused ? "route" : "check"} />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="text-sm font-semibold text-foreground">{paused ? "Recorrido en pausa" : "Recorrido completado"}</p>
          <p className="text-[0.8125rem] text-muted-foreground">
            {paused
              ? `«${notice.tour.title}» se quedó en el paso ${(step ?? 0) + 1}. Lo puedes continuar ahora o desde Ayuda.`
              : `Has terminado «${notice.tour.title}». Hay recorridos técnicos por área en Ayuda.`}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            {paused ? (
              <button type="button" className="lab-btn lab-btn-primary" onClick={() => engine.resume(notice.tour.id)}>
                <Icon name="play" size={14} /> Continuar
              </button>
            ) : (
              <button
                type="button"
                className="lab-btn lab-btn-primary"
                onClick={() => {
                  setNotice(null);
                  onOpenTours();
                }}
              >
                <Icon name="route" size={14} /> Ver recorridos
              </button>
            )}
            <button type="button" className="lab-btn" onClick={() => setNotice(null)}>
              Cerrar aviso
            </button>
          </div>
        </div>
      </aside>
    );
  }
  return null;
}
