import { Icon } from "../icons";
import { Sheet } from "../Sheet";
import { LAB_TOURS } from "../tours";
import { engine, useOnboardingPrefs, useOnboardingState } from "./store";

/**
 * Centro de recorridos: estado de cada uno (sin empezar, en pausa en el paso N, completado) y
 * sus acciones. El recorrido del área actual aparece primero.
 */
export function ToursDialog({ open, onClose, areaId, onEdit }: { open: boolean; onClose: () => void; areaId: string | null; onEdit: () => void }) {
  const state = useOnboardingState();
  useOnboardingPrefs(); // los títulos y pasos personalizados se releen al cambiar
  const tours = [...LAB_TOURS].sort((a, b) => Number(b.context === areaId) - Number(a.context === areaId));

  const launch = (action: () => boolean) => {
    if (action()) onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="center"
      title="Recorridos guiados"
      description="Cada recorrido lleva a las pantallas que explica y señala el elemento concreto. Puedes cerrarlo en cualquier paso y continuar después."
      footer={
        <>
          <button type="button" className="lab-btn" onClick={onEdit}>
            <Icon name="pen" size={14} /> Personalizar onboarding
          </button>
          <button
            type="button"
            className="lab-btn ml-auto"
            onClick={() => engine.reset()}
            disabled={!state.completed.length && !Object.keys(state.paused).length && !state.dismissed}
          >
            <Icon name="restart" size={14} /> Restablecer progreso
          </button>
        </>
      }
    >
      <ul className="grid gap-2" aria-label="Recorridos disponibles">
        {tours.map((base) => {
          const tour = engine.tour(base.id) ?? base;
          const done = state.completed.includes(base.id);
          const pausedAt = state.paused[base.id];
          const total = tour.steps.length;
          const here = base.context !== undefined && base.context === areaId;
          return (
            <li key={base.id} className="lab-card grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" data-tour-item={base.id}>
              <div className="grid gap-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">{tour.title}</span>
                  {here ? <span className="lab-chip lab-chip-brand">Esta área</span> : null}
                  {done ? (
                    <span className="lab-chip">
                      <Icon name="check" size={12} /> Completado
                    </span>
                  ) : null}
                  {pausedAt !== undefined ? <span className="lab-chip">En pausa · paso {Math.min(pausedAt + 1, total)} de {total}</span> : null}
                </p>
                <p className="text-sm text-muted-foreground">{tour.description}</p>
                <p className="font-mono text-[0.6875rem] text-subtle-foreground">
                  {total} paso{total === 1 ? "" : "s"} · ~{tour.minutes} min{total === 0 ? " · sin pasos activos (actívalos en el editor)" : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {pausedAt !== undefined ? (
                  <button type="button" className="lab-btn lab-btn-primary" disabled={!total} onClick={() => launch(() => engine.resume(base.id))}>
                    <Icon name="play" size={14} /> Continuar
                  </button>
                ) : null}
                <button
                  type="button"
                  className={`lab-btn ${pausedAt === undefined ? "lab-btn-primary" : ""}`}
                  disabled={!total}
                  aria-label={`${done || pausedAt !== undefined ? "Empezar de nuevo" : "Empezar"}: ${tour.title}`}
                  onClick={() => launch(() => engine.restart(base.id))}
                >
                  <Icon name={done || pausedAt !== undefined ? "restart" : "play"} size={14} />
                  {done || pausedAt !== undefined ? "Empezar de nuevo" : "Empezar"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
