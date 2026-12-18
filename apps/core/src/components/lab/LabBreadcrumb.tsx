"use client";

import { FRAME_META, type PortfolioFrameId } from "@portfolio/contracts";
import Link from "next/link";
import { useLabLocation } from "./lab-location";

const crumbBtn = "rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * Miga de pan del host para un laboratorio. Los niveles posteriores al framework llegan del
 * propio frame (ROUTE.trail): reflejan la ruta real del laboratorio y son navegables.
 * Con frames que no envían migas se queda en «Inicio / Laboratorio / React».
 */
export function LabBreadcrumb({ frameId }: { frameId: PortfolioFrameId }) {
  const location = useLabLocation(frameId);
  const trail = location?.trail ?? [];
  const label = FRAME_META[frameId].label;
  const deep = trail.length > 0;

  return (
    <nav aria-label="Ruta de navegación" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link href="/" className={crumbBtn}>
            Inicio
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href="/lab" className={crumbBtn}>
            Laboratorio
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current={deep ? undefined : "page"} className={deep ? undefined : "text-foreground"}>
          {deep && location?.home ? (
            <button type="button" className={crumbBtn} onClick={() => location.navigate(location.home!)}>
              {label}
            </button>
          ) : (
            label
          )}
        </li>
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          return [
            <li key={`${crumb.path}-sep`} aria-hidden="true">
              /
            </li>,
            <li key={crumb.path} aria-current={last ? "page" : undefined} className={last ? "text-foreground" : undefined}>
              {last ? (
                crumb.label
              ) : (
                <button type="button" className={crumbBtn} onClick={() => location?.navigate(crumb.path)}>
                  {crumb.label}
                </button>
              )}
            </li>,
          ];
        })}
      </ol>
    </nav>
  );
}
