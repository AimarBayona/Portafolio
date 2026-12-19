import { Icon } from "./icons";
import { demoPath, GROUPS, type Resolved } from "./manifest";
import { hrefFor } from "./router";

const item =
  "lab-nav-item group relative flex min-h-10 items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2";
const idle = "text-muted-foreground hover:bg-surface hover:text-foreground";

/**
 * Explorador del laboratorio (barra lateral en escritorio, panel en móvil). Agrupa las áreas
 * por propósito con un índice estable y despliega las demos del área actual: el visitante ve
 * dónde está y qué tiene al lado sin abrir menús.
 */
export function LabNav({ current, onNavigate }: { current: Resolved; onNavigate?: () => void }) {
  const areaId = current.kind === "area" || current.kind === "demo" ? current.area.id : null;
  const demoId = current.kind === "demo" ? current.demo.id : null;

  return (
    <nav aria-label="Mapa del laboratorio" className="grid gap-5 text-sm">
      <a href={hrefFor("")} onClick={onNavigate} aria-current={current.kind === "home" ? "page" : undefined} className={`${item} ${current.kind === "home" ? "" : idle}`}>
        <Icon name="map" />
        Inicio · mapa
      </a>
      {GROUPS.map((group, g) => (
        <div key={group.label} className="grid gap-1">
          <p className="flex items-center gap-2 px-2.5 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle-foreground">
            <span aria-hidden="true">{String(g + 1).padStart(2, "0")}</span>
            {group.label}
          </p>
          <ul className="grid gap-0.5">
            {group.areas.map((area) => {
              const here = area.id === areaId;
              const single = area.demos.length === 1;
              const pageHere = here && (single || current.kind === "area");
              return (
                <li key={area.id}>
                  <a href={hrefFor(area.id)} onClick={onNavigate} aria-current={pageHere ? "page" : here ? "location" : undefined} className={`${item} ${here ? "" : idle}`}>
                    <Icon name={area.icon} className={here ? "text-[var(--color-brand-ink)]" : ""} />
                    <span className="min-w-0 flex-1 truncate">{area.label}</span>
                    {single ? null : (
                      <span className="font-mono text-[0.6875rem] text-subtle-foreground" aria-label={`${area.demos.length} demos`}>
                        {area.demos.length}
                      </span>
                    )}
                  </a>
                  {here && !single ? (
                    <ul className="ml-[1.375rem] mt-0.5 grid gap-0.5 border-l border-border pl-2">
                      {area.demos.map((demo) => {
                        const on = demo.id === demoId;
                        return (
                          <li key={demo.id}>
                            <a
                              href={hrefFor(demoPath(area, demo))}
                              onClick={onNavigate}
                              aria-current={on ? "page" : undefined}
                              className={`flex min-h-9 items-center gap-2 rounded-[var(--radius-sm)] px-2 text-[0.8125rem] leading-snug transition-colors focus-visible:outline-2 ${on ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                            >
                              <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${on ? "bg-[var(--color-brand)]" : "bg-border-strong"}`} />
                              {demo.title}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
