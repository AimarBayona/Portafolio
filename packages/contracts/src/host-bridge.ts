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
  if (!expected.source || event.origin !== expected.origin) return null;
  const data: unknown = event.data;
  if (!isFrameToHostMessage(data) || data.frameId !== expected.frameId) return null;
  if (event.source === expected.source) return data;
  // Un FRAME_DISCONNECT enviado en `pagehide` llega cuando el documento emisor ya fue
  // descartado: el navegador entrega `source = null`. Se acepta sólo ese caso (mismo origin,
  // sin source y sólo este tipo): su único efecto es pasar a "disconnected" hasta el
  // siguiente FRAME_READY, que sí exige el source exacto.
  if (event.source === null && data.type === "FRAME_DISCONNECT") return data;
  return null;
}

/** Envía un mensaje tipado al iframe hijo restringido a su origin. */
export function postToFrame(target: Window | null | undefined, payload: HostToFramePayload, targetOrigin: string): boolean {
  if (!target) return false;
  target.postMessage(createMessage(payload), targetOrigin);
  return true;
}
