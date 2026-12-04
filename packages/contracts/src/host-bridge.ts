import type { PortfolioFrameId } from "./frames";
import { createMessage, isFrameToHostMessage, type FrameToHostMessage, type HostToFramePayload } from "./messages";

/**
 * Filtro del lado host: acepta un mensaje sólo si llega del origin esperado,
 * desde la ventana exacta del iframe y cumple el esquema para ese frame.
 */
export function readFrameMessage(
  event: Pick<MessageEvent, "origin" | "source" | "data">,
  expected: { origin: string; source: Window | null | undefined; frameId: PortfolioFrameId },
): FrameToHostMessage | null {
  if (!expected.source || event.origin !== expected.origin || event.source !== expected.source) return null;
  const data: unknown = event.data;
  if (!isFrameToHostMessage(data) || data.frameId !== expected.frameId) return null;
  return data;
}

/** Envía un mensaje tipado al iframe hijo restringido a su origin. */
export function postToFrame(target: Window | null | undefined, payload: HostToFramePayload, targetOrigin: string): boolean {
  if (!target) return false;
  target.postMessage(createMessage(payload), targetOrigin);
  return true;
}
