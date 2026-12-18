import { isPortfolioFrameId, type PortfolioFrameId } from "./frames";
import { isPaletteSeed, type PaletteSeed } from "./palette";
import { isRecordEnvelope, isRecordSyncStatus, isSharedRecord, type RecordSyncStatus, type SharedRecord } from "./records";
import { isFrameAppearance, type FrameAppearance } from "./settings";
import { isThemeMode, isThemePalette, type ThemeMode, type ThemePalette } from "./theme";

/**
 * Versión del protocolo. Se incrementa ante cualquier cambio incompatible de payload.
 * v2: namespace `channel`, handshake con tema inicial, secciones, errores e interacciones.
 * Extensiones aditivas de v2 (FRAME_PING/FRAME_PONG/FRAME_DISCONNECT): un frame antiguo
 * ignora FRAME_PING y el host sólo vigila el latido tras recibir el primer FRAME_PONG.
 * `palette` (opcional en HOST_READY/THEME) también es aditivo: un frame antiguo aplica
 * sólo el modo; uno actual, modo y paleta. `custom` (semilla de la paleta personalizada,
 * tres colores hex) acompaña a `palette: "custom"`: cada frame deriva los mismos tokens.
 * Extensiones aditivas de diagnóstico (Control Center): `appearance` (densidad, radios,
 * movimiento, contraste… ver settings.ts), PROBE → PROBE_RESULT y FRAME_REJECTED (el frame
 * informa de un mensaje del host que no superó su validación). Un frame previo ignora PROBE.
 * Extensión aditiva de datos (records.ts): RECORD_PUSH (frame → host) y RECORD_STATE
 * (host → frame) para compartir un registro de negocio con control de revisión.
 */
export const PORTFOLIO_MESSAGE_VERSION = 2 as const;

/** Namespace que distingue nuestros mensajes de otro tráfico postMessage (extensiones, devtools…). */
export const PORTFOLIO_CHANNEL = "portfolio" as const;

export type FrameSection = { id: string; label: string };

/**
 * Navegación profunda (extensión aditiva de v2):
 * - `FRAME_READY.nav = "frame"`: el frame dibuja su propia navegación (barra lateral, migas,
 *   búsqueda). El host deja de mostrar la fila de secciones y le da altura fija al iframe.
 * - `ROUTE.path` / `ROUTE.trail`: ruta completa dentro del frame (`area/demo`) y sus migas
 *   legibles, para que la miga del host llegue hasta la demo.
 * - `NAVIGATE.path`: el host pide una ruta profunda. Un frame previo la ignora y usa `section`.
 * Los validadores ignoran campos desconocidos: host y frames de distintas versiones conviven.
 */
export const FRAME_PATH = /^[a-z0-9-]{1,40}(?:\/[a-z0-9-]{1,40}){0,3}$/;
export type FrameNavMode = "frame";
export type RouteCrumb = { path: string; label: string };
export const MAX_TRAIL = 5;

export function isFramePath(value: unknown): value is string {
  return typeof value === "string" && FRAME_PATH.test(value);
}

/** Primer segmento de una ruta: la sección de primer nivel que entiende cualquier host. */
export function sectionOfPath(path: string): string {
  return path.split("/")[0] ?? path;
}

/**
 * Sondas de diagnóstico que el host puede pedir a un frame. Todas recorren el canal real:
 * - `state`: el frame responde con el tema y la apariencia que tiene aplicados.
 * - `emit-*`: el frame envía a propósito un mensaje inválido; la validación real del host lo rechaza.
 * - `throw-error`: el frame lanza un error no capturado; su listener global lo reporta como FRAME_ERROR.
 */
export const PROBE_KINDS = ["state", "emit-invalid-schema", "emit-bad-version", "emit-unknown-type", "throw-error"] as const;
export type ProbeKind = (typeof PROBE_KINDS)[number];

export function isProbeKind(value: unknown): value is ProbeKind {
  return typeof value === "string" && (PROBE_KINDS as readonly string[]).includes(value);
}

type Envelope = { v: typeof PORTFOLIO_MESSAGE_VERSION; channel: typeof PORTFOLIO_CHANNEL };

/** Host → Frame */
export type HostToFrameMessage = Envelope &
  (
    | { type: "HOST_READY"; frameId: PortfolioFrameId; theme: ThemeMode; palette?: ThemePalette; custom?: PaletteSeed; appearance?: FrameAppearance }
    | { type: "THEME"; theme: ThemeMode; palette?: ThemePalette; custom?: PaletteSeed; appearance?: FrameAppearance }
    | { type: "NAVIGATE"; section: string; path?: string }
    /** Latido del host: el frame debe contestar FRAME_PONG con el mismo `nonce`. */
    | { type: "FRAME_PING"; frameId: PortfolioFrameId; nonce: number }
    /** Diagnóstico: el frame contesta PROBE_RESULT con el mismo `nonce`. */
    | { type: "PROBE"; frameId: PortfolioFrameId; probe: ProbeKind; nonce: number }
    /** Estado vigente del registro compartido; `reasons` explica un rechazo o conflicto. */
    | { type: "RECORD_STATE"; frameId: PortfolioFrameId; record: SharedRecord; revision: number; status: RecordSyncStatus; reasons?: string[] }
  );

/** Frame → Host */
export type FrameToHostMessage = Envelope &
  (
    | { type: "FRAME_READY"; frameId: PortfolioFrameId; sections: FrameSection[]; nav?: FrameNavMode }
    | { type: "RESIZE"; frameId: PortfolioFrameId; height: number }
    | { type: "ROUTE"; frameId: PortfolioFrameId; section: string; path?: string; trail?: RouteCrumb[] }
    | { type: "FRAME_ERROR"; frameId: PortfolioFrameId; message: string; fatal: boolean }
    | { type: "INTERACTION"; frameId: PortfolioFrameId; action: string; detail?: string }
    | { type: "FRAME_PONG"; frameId: PortfolioFrameId; nonce: number }
    /** El frame se descarga (navegación, recarga, cierre): el host pasa a DISCONNECTED. */
    | { type: "FRAME_DISCONNECT"; frameId: PortfolioFrameId; reason: string }
    | { type: "PROBE_RESULT"; frameId: PortfolioFrameId; probe: ProbeKind; nonce: number; ok: boolean; detail: string }
    /** Un mensaje del host con el canal del portafolio no superó la validación del frame. */
    | { type: "FRAME_REJECTED"; frameId: PortfolioFrameId; received: string; reason: string }
    /** Propuesta de cambio del registro sobre `baseRevision`. El contenido lo valida el host. */
    | { type: "RECORD_PUSH"; frameId: PortfolioFrameId; record: Record<string, unknown>; baseRevision: number }
  );

export type PortfolioMessage = HostToFrameMessage | FrameToHostMessage;

type Without<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;
export type HostToFramePayload = Without<HostToFrameMessage, "v" | "channel">;
export type FrameToHostPayload = Without<FrameToHostMessage, "v" | "channel">;

export function createMessage<T extends HostToFramePayload | FrameToHostPayload>(
  payload: T,
): T & Envelope {
  return { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, ...payload };
}

/* ------------------------------------------------------------------------- */
/* Validación de esquemas (sin dependencias: los payloads son pequeños y fijos) */
/* ------------------------------------------------------------------------- */

const MAX_TEXT = 500;
const MAX_HEIGHT = 50_000;
const SECTION_ID = /^[a-z0-9-]{1,40}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isShortText(value: unknown, max = MAX_TEXT): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

function isSectionId(value: unknown): value is string {
  return typeof value === "string" && SECTION_ID.test(value);
}

function isNonce(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isSections(value: unknown): value is FrameSection[] {
  return (
    Array.isArray(value) &&
    value.length <= 12 &&
    value.every((s) => isRecord(s) && isSectionId(s["id"]) && isShortText(s["label"], 60))
  );
}

/** Ruta opcional coherente con su sección: `path` debe empezar por `section`. */
function isOptionalPathOf(path: unknown, section: unknown): boolean {
  return path === undefined || (isFramePath(path) && sectionOfPath(path) === section);
}

function isOptionalTrail(value: unknown): boolean {
  return (
    value === undefined ||
    (Array.isArray(value) && value.length >= 1 && value.length <= MAX_TRAIL && value.every((c) => isRecord(c) && isFramePath(c["path"]) && isShortText(c["label"], 60)))
  );
}

/** Campo opcional: ausente es válido; presente debe ser una paleta conocida. */
function isOptionalPalette(value: unknown): boolean {
  return value === undefined || isThemePalette(value);
}

/** Semilla opcional: ausente es válida; presente, tres colores `#rrggbb` exactos. */
function isOptionalSeed(value: unknown): boolean {
  return value === undefined || isPaletteSeed(value);
}

function isOptionalAppearance(value: unknown): boolean {
  return value === undefined || isFrameAppearance(value);
}

function hasEnvelope(data: unknown): data is Record<string, unknown> {
  return (
    isRecord(data) &&
    data["v"] === PORTFOLIO_MESSAGE_VERSION &&
    data["channel"] === PORTFOLIO_CHANNEL &&
    typeof data["type"] === "string"
  );
}

export function isHostToFrameMessage(data: unknown): data is HostToFrameMessage {
  if (!hasEnvelope(data)) return false;
  switch (data["type"]) {
    case "HOST_READY":
      return isPortfolioFrameId(data["frameId"]) && isThemeMode(data["theme"]) && isOptionalPalette(data["palette"]) && isOptionalSeed(data["custom"]) && isOptionalAppearance(data["appearance"]);
    case "THEME":
      return isThemeMode(data["theme"]) && isOptionalPalette(data["palette"]) && isOptionalSeed(data["custom"]) && isOptionalAppearance(data["appearance"]);
    case "NAVIGATE":
      return isSectionId(data["section"]) && isOptionalPathOf(data["path"], data["section"]);
    case "FRAME_PING":
      return isPortfolioFrameId(data["frameId"]) && isNonce(data["nonce"]);
    case "PROBE":
      return isPortfolioFrameId(data["frameId"]) && isProbeKind(data["probe"]) && isNonce(data["nonce"]);
    case "RECORD_STATE":
      return (
        isPortfolioFrameId(data["frameId"]) &&
        isSharedRecord(data["record"]) &&
        isNonce(data["revision"]) &&
        isRecordSyncStatus(data["status"]) &&
        (data["reasons"] === undefined || (Array.isArray(data["reasons"]) && data["reasons"].length <= 10 && data["reasons"].every((r) => isShortText(r, 200))))
      );
    default:
      return false;
  }
}

const HOST_TYPES = ["HOST_READY", "THEME", "NAVIGATE", "FRAME_PING", "PROBE", "RECORD_STATE"];

/**
 * Motivo legible por el que un dato no es un HostToFrameMessage válido, o `null` si lo es
 * o si no pertenece al canal del portafolio (tráfico ajeno: se ignora sin informar).
 */
export function explainHostToFrameRejection(data: unknown): string | null {
  if (!isRecord(data) || data["channel"] !== PORTFOLIO_CHANNEL) return null;
  if (isHostToFrameMessage(data)) return null;
  if (data["v"] !== PORTFOLIO_MESSAGE_VERSION) return `versión de protocolo incompatible (v${String(data["v"])})`;
  if (typeof data["type"] !== "string" || !HOST_TYPES.includes(data["type"])) return `tipo desconocido (${String(data["type"])})`;
  return `payload de ${data["type"]} no cumple el esquema`;
}

export function isFrameToHostMessage(data: unknown): data is FrameToHostMessage {
  if (!hasEnvelope(data) || !isPortfolioFrameId(data["frameId"])) return false;
  switch (data["type"]) {
    case "FRAME_READY":
      return isSections(data["sections"]) && (data["nav"] === undefined || data["nav"] === "frame");
    case "RESIZE":
      return (
        typeof data["height"] === "number" &&
        Number.isFinite(data["height"]) &&
        data["height"] >= 0 &&
        data["height"] <= MAX_HEIGHT
      );
    case "ROUTE":
      return isSectionId(data["section"]) && isOptionalPathOf(data["path"], data["section"]) && isOptionalTrail(data["trail"]);
    case "FRAME_ERROR":
      return isShortText(data["message"]) && typeof data["fatal"] === "boolean";
    case "INTERACTION":
      return (
        isShortText(data["action"], 80) &&
        (data["detail"] === undefined || isShortText(data["detail"], 200))
      );
    case "FRAME_PONG":
      return isNonce(data["nonce"]);
    case "FRAME_DISCONNECT":
      return isShortText(data["reason"], 80);
    case "PROBE_RESULT":
      return isProbeKind(data["probe"]) && isNonce(data["nonce"]) && typeof data["ok"] === "boolean" && isShortText(data["detail"], 300);
    case "FRAME_REJECTED":
      return isShortText(data["received"], 40) && isShortText(data["reason"], 200);
    case "RECORD_PUSH":
      return isRecordEnvelope(data["record"]) && isNonce(data["baseRevision"]);
    default:
      return false;
  }
}

/** Recorta textos arbitrarios (p. ej. mensajes de error) al tamaño admitido por el contrato. */
export function truncate(text: string, max = MAX_TEXT): string {
  const clean = text.trim() || "Error desconocido";
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
