import { Icon } from "./icons";
import { LAB, trailOf, type Resolved } from "./manifest";
import { hrefFor } from "./router";

/** Migas del laboratorio: misma fuente (trailOf) que las que recibe el host en ROUTE. */
export function Breadcrumbs({ current, className = "" }: { current: Resolved; className?: string }) {
  const trail = trailOf(current);
  return (
    <nav aria-label="Ubicación en el laboratorio" data-tour="crumbs" className={`min-w-0 text-sm ${className}`}>
      <ol className="flex min-w-0 items-center gap-1 text-muted-foreground">
        <li className="shrink-0">
          {trail.length ? (
            <a href={hrefFor("")} className="rounded-sm hover:text-foreground focus-visible:outline-2">
              {LAB.short}
            </a>
          ) : (
            <span aria-current="page" className="text-foreground">
              {LAB.short}
            </span>
          )}
        </li>
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          return (
            <li key={crumb.path} className={`flex min-w-0 items-center gap-1 ${last ? "" : "shrink-0"}`}>
              <Icon name="chevronRight" size={14} className="text-subtle-foreground" />
              {last ? (
                <span aria-current="page" className="truncate text-foreground">
                  {crumb.label}
                </span>
              ) : (
                <a href={hrefFor(crumb.path)} className="rounded-sm hover:text-foreground focus-visible:outline-2">
                  {crumb.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
