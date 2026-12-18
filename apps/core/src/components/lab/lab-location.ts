"use client";

import type { PortfolioFrameId, RouteCrumb } from "@portfolio/contracts";
import { useSyncExternalStore } from "react";

/**
 * Ubicación del laboratorio embebido, compartida entre FrameHost (que la recibe por ROUTE) y
 * la miga de pan de la página (que vive fuera de FrameHost). Store mínimo: sin Context para
 * que la página no tenga que envolver todo en un proveedor.
 */
export type LabLocation = {
  /** Migas dentro del laboratorio (sin la raíz), tal como las envía el frame. */
  trail: RouteCrumb[];
  /** Sección inicial declarada por el frame: destino de la miga «React», «Angular»… */
  home: string | null;
  navigate: (path: string) => void;
};

const locations = new Map<PortfolioFrameId, LabLocation>();
const listeners = new Set<() => void>();

export function publishLabLocation(frameId: PortfolioFrameId, location: LabLocation | null) {
  if (location) locations.set(frameId, location);
  else locations.delete(frameId);
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useLabLocation(frameId: PortfolioFrameId): LabLocation | null {
  return useSyncExternalStore(
    subscribe,
    () => locations.get(frameId) ?? null,
    () => null,
  );
}
