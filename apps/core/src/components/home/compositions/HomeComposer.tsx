"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { LAYOUT_BY_ID } from "@/config/layouts";
import { useSettings } from "@/components/settings/SettingsProvider";

function Loading() {
  return (
    <div className="container-pf grid gap-4 py-16" aria-busy="true" aria-label="Cargando composición">
      <div className="skeleton h-4 w-32 rounded-sm" />
      <div className="skeleton h-14 w-3/4 rounded-md" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="skeleton h-40 rounded-lg" />
        <div className="skeleton h-40 rounded-lg" />
        <div className="skeleton h-40 rounded-lg" />
      </div>
    </div>
  );
}

/* Cada composición es un chunk propio: la portada por defecto no descarga ninguna. */
const COMPOSITIONS = {
  bento: dynamic(() => import("./BentoHome"), { ssr: false, loading: Loading }),
  minimal: dynamic(() => import("./MinimalHome"), { ssr: false, loading: Loading }),
  corporate: dynamic(() => import("./CorporateHome"), { ssr: false, loading: Loading }),
  immersive: dynamic(() => import("./ImmersiveHome"), { ssr: false, loading: Loading }),
} as const;

/**
 * Elige la composición de la portada según la estrategia activa. `children` son las
 * secciones renderizadas en el servidor (Editorial y Workspace las usan tal cual); las
 * demás estrategias consumen el mismo modelo de contenido con su propia composición.
 */
export function HomeComposer({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const strategy = LAYOUT_BY_ID[settings.layout].composition;
  const composition = strategy === "custom" ? settings.home : strategy;
  if (composition === "sections") return <>{children}</>;
  const Composition = COMPOSITIONS[composition];
  return <Composition />;
}
