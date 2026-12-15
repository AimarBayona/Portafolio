"use client";

import { createMessage, FRAME_IDS, FRAME_META, PORTFOLIO_CHANNEL, PORTFOLIO_MESSAGE_VERSION, PROBE_KINDS, type PortfolioFrameId, type ProbeKind } from "@portfolio/contracts";
import { useMemo, useState } from "react";
import type { FrameStatus, LogEntry } from "@/components/lab/useFrameBridge";
import { FRAME_HANDSHAKE_TIMEOUT_MS } from "@/config/site";
import { FrameSlot, useEcosystem, type FrameSnapshot } from "./ecosystem";

export const STATUS: Record<FrameStatus | "idle", { label: string; dot: string }> = {
  idle: { label: "No montado", dot: "bg-border-strong" },
  connecting: { label: "Conectando", dot: "animate-pulse bg-warning" },
  connected: { label: "Conectado", dot: "bg-success" },
  disconnected: { label: "Desconectado", dot: "bg-danger" },
  error: { label: "Error", dot: "bg-danger" },
};

const ms = (v: number | null) => (v === null ? "—" : `${v} ms`);

export function StatusPill({ snap }: { snap?: FrameSnapshot }) {
  const s = STATUS[snap?.status ?? "idle"];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span aria-hidden="true" className={`size-2 rounded-full ${s.dot}`} />
      {s.label}
      {snap?.partitioned ? <span className="rounded-sm bg-warning-surface px-1.5 font-mono text-[0.625rem] text-foreground">partición</span> : null}
    </span>
  );
}

/** Vista general: estado real de cada aplicación del ecosistema. */
export function SystemOverview() {
  const { mounted, setMounted, snapshots } = useEcosystem();
  const anyMounted = FRAME_IDS.some((id) => mounted[id]);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => FRAME_IDS.forEach((id) => setMounted(id, true))} className="min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90">
          Montar los cuatro microfrontends
        </button>
        {anyMounted ? (
          <button type="button" onClick={() => FRAME_IDS.forEach((id) => setMounted(id, false))} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2">
            Desmontar todos
          </button>
        ) : null}
      </div>
      <div tabIndex={0} className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Estado de las aplicaciones del ecosistema</caption>
          <thead className="bg-surface-2 text-xs text-muted-foreground">
            <tr>
              {["Aplicación", "Estado", "Handshake", "Latido (RTT)", "Recibidos", "Enviados", "Rechazados", "Intento", ""].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            <tr className="border-t border-border">
              <th scope="row" className="px-3 py-2.5 font-sans text-sm font-medium text-foreground">Next.js 16 · host</th>
              <td className="px-3 py-2.5 font-sans"><span className="inline-flex items-center gap-1.5 text-sm"><span aria-hidden="true" className="size-2 rounded-full bg-success" />Sirviendo esta página</span></td>
              <td colSpan={7} className="px-3 py-2.5 text-muted-foreground">Orquestador: valida origin, source y esquema de cada mensaje entrante.</td>
            </tr>
            {FRAME_IDS.map((id) => {
              const s = snapshots[id];
              const m = s?.metrics;
              return (
                <tr key={id} className="border-t border-border">
                  <th scope="row" className="px-3 py-2.5 font-sans text-sm font-medium text-foreground">
                    <span aria-hidden="true" className="mr-2 inline-block size-2 rounded-full" style={{ background: `var(--brand-${id})` }} />
                    {FRAME_META[id].label} {FRAME_META[id].version}
                  </th>
                  <td className="px-3 py-2.5 font-sans"><StatusPill snap={s} /></td>
                  <td className="px-3 py-2.5">{ms(m?.handshakeMs ?? null)}</td>
                  <td className="px-3 py-2.5">{ms(m?.rttMs ?? null)}</td>
                  <td className="px-3 py-2.5">{m?.received ?? "—"}</td>
                  <td className="px-3 py-2.5">{m?.sent ?? "—"}</td>
                  <td className={`px-3 py-2.5 ${m && m.rejected + m.rejectedByFrame > 0 ? "text-danger" : ""}`}>{m ? `${m.rejected} host · ${m.rejectedByFrame} frame` : "—"}</td>
                  <td className="px-3 py-2.5">{s ? s.attempt + 1 : "—"}</td>
                  <td className="px-3 py-2.5 text-right font-sans">
                    <button type="button" onClick={() => setMounted(id, !mounted[id])} className="min-h-9 rounded-full border border-border px-3 text-xs hover:bg-surface-2">
                      {mounted[id] ? "Desmontar" : "Montar"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Handshake: desde la creación del iframe hasta el primer FRAME_READY válido. RTT: último FRAME_PING → FRAME_PONG (latido cada 10 s). Todo medido en este
        navegador.
      </p>
      {anyMounted ? (
        <div className="grid gap-3 md:grid-cols-2">
          {FRAME_IDS.filter((id) => mounted[id]).map((id) => (
            <figure key={id} className="grid gap-1.5">
              <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{FRAME_META[id].label}</span>
                <StatusPill snap={snapshots[id]} />
              </figcaption>
              <FrameSlot id={id} height={260} />
            </figure>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const PROBE_LABEL: Record<ProbeKind, string> = {
  state: "Pedir estado aplicado (tema y apariencia)",
  "emit-invalid-schema": "Que el frame envíe un RESIZE inválido",
  "emit-bad-version": "Que el frame envíe un mensaje v1",
  "emit-unknown-type": "Que el frame envíe un tipo desconocido",
  "throw-error": "Provocar un error no capturado en el frame",
};

/** Mensajes host → frame malformados a propósito: el frame debe rechazarlos (FRAME_REJECTED). */
const INVALID_SAMPLES: { label: string; data: Record<string, unknown> }[] = [
  { label: "Versión incompatible (v: 1)", data: { v: 1, channel: PORTFOLIO_CHANNEL, type: "THEME", theme: "dark" } },
  { label: "Tipo desconocido", data: { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, type: "SELF_DESTRUCT" } },
  { label: "Sección con path traversal", data: { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, type: "NAVIGATE", section: "../admin" } },
  { label: "Tema fuera del esquema", data: { v: PORTFOLIO_MESSAGE_VERSION, channel: PORTFOLIO_CHANNEL, type: "THEME", theme: "neon" } },
];

function Action({ onClick, children, disabled, tone = "default" }: { onClick: () => void; children: React.ReactNode; disabled?: boolean; tone?: "default" | "danger" | "sim" }) {
  const tones = { default: "border-border-strong hover:bg-surface-2", danger: "border-danger/50 text-danger hover:bg-danger-surface", sim: "border-dashed border-warning hover:bg-warning-surface" };
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`min-h-10 rounded-full border px-3.5 text-left text-sm ${tones[tone]}`}>
      {children}
    </button>
  );
}

/** Centro de control de un microfrontend: handshake, eventos válidos e inválidos, fallos y recuperación. */
export function MicrofrontendControl() {
  const { mounted, setMounted, snapshots, api, timeouts, setTimeoutMs } = useEcosystem();
  const [frame, setFrame] = useState<PortfolioFrameId>("react");
  const snap = snapshots[frame];
  const a = api(frame);
  const live = snap?.status === "connected";
  const [draft, setDraft] = useState(() => JSON.stringify(createMessage({ type: "NAVIGATE", section: "overview" }), null, 2));
  const [draftError, setDraftError] = useState<string | null>(null);
  const shortTimeout = timeouts[frame] !== FRAME_HANDSHAKE_TIMEOUT_MS;

  const sendDraft = () => {
    try {
      const data: unknown = JSON.parse(draft);
      setDraftError(null);
      a?.sendRaw(data, "PAYLOAD EDITADO");
    } catch {
      setDraftError("El texto no es JSON válido; no se envía nada.");
    }
  };

  return (
    <div className="grid gap-5">
      <div role="radiogroup" aria-label="Microfrontend" className="flex flex-wrap gap-1.5">
        {FRAME_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={frame === id}
            onClick={() => setFrame(id)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm ${frame === id ? "border-foreground bg-surface-inverse text-inverse-foreground" : "border-border hover:bg-surface-2"}`}
          >
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${id})` }} />
            {FRAME_META[id].label}
          </button>
        ))}
      </div>

      {!mounted[frame] ? (
        <div className="rounded-lg border border-dashed border-border-strong p-6 text-center">
          <p className="text-foreground">{FRAME_META[frame].label} no está montado.</p>
          <button type="button" onClick={() => setMounted(frame, true)} className="mt-3 min-h-10 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground">
            Montar y ejecutar el handshake
          </button>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="grid content-start gap-4 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
              <StatusPill snap={snap} />
              <span className="font-mono text-xs text-muted-foreground">{snap?.origin}</span>
            </div>
            {snap?.lastError ? <p role="alert" className="rounded-md border border-danger/40 bg-danger-surface p-3 text-sm text-foreground">{snap.lastError}</p> : null}

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-1">Ciclo de vida</legend>
              <div className="flex flex-wrap gap-2">
                <Action onClick={() => a?.retry()}>Reconectar (nuevo handshake)</Action>
                <Action tone="danger" onClick={() => a?.unload()} disabled={!live}>Descargar el iframe (FRAME_DISCONNECT real)</Action>
                <Action
                  tone="sim"
                  onClick={() => {
                    setTimeoutMs(frame, 4000);
                    a?.setPartition(true);
                    a?.retry();
                  }}
                >
                  Simular timeout (partición + límite de 4 s)
                </Action>
                <Action tone="sim" onClick={() => a?.setPartition(!snap?.partitioned)}>{snap?.partitioned ? "Quitar partición" : "Activar partición de red"}</Action>
                {shortTimeout || snap?.partitioned ? (
                  <Action
                    onClick={() => {
                      setTimeoutMs(frame, FRAME_HANDSHAKE_TIMEOUT_MS);
                      a?.setPartition(false);
                      a?.retry();
                    }}
                  >
                    Restablecer y reconectar
                  </Action>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Las acciones con borde discontinuo son simulaciones locales del host (descarta lo que llega del frame). Descargar el iframe y reconectar usan el
                ciclo de vida real del protocolo.
              </p>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-1">Eventos válidos</legend>
              <div className="flex flex-wrap gap-2">
                {snap?.sections.map((s) => (
                  <Action key={s.id} disabled={!live} onClick={() => a?.navigate(s.id)}>
                    NAVIGATE · {s.label}
                  </Action>
                ))}
                <Action disabled={!live} onClick={() => a?.probe("state")}>{PROBE_LABEL.state}</Action>
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-1">Host → frame inválidos (el frame responde FRAME_REJECTED)</legend>
              <div className="flex flex-wrap gap-2">
                {INVALID_SAMPLES.map((s) => (
                  <Action key={s.label} tone="danger" disabled={!live} onClick={() => a?.sendRaw(s.data, `INVÁLIDO · ${s.label}`)}>
                    {s.label}
                  </Action>
                ))}
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-1">Frame → host inválidos (los rechaza la validación del host)</legend>
              <div className="flex flex-wrap gap-2">
                {PROBE_KINDS.filter((k) => k.startsWith("emit-")).map((k) => (
                  <Action key={k} tone="danger" disabled={!live} onClick={() => a?.probe(k)}>
                    {PROBE_LABEL[k]}
                  </Action>
                ))}
                <Action tone="danger" disabled={!live} onClick={() => a?.probe("throw-error")}>{PROBE_LABEL["throw-error"]}</Action>
              </div>
            </fieldset>

            <div className="grid gap-2">
              <label htmlFor="cc-draft" className="eyebrow">Payload editable (host → frame, sin validar en el envío)</label>
              <textarea id="cc-draft" value={draft} onChange={(e) => setDraft(e.target.value)} rows={7} spellCheck={false} className="w-full rounded-md border border-border-strong bg-background p-3 font-mono text-xs text-foreground" />
              <div className="flex flex-wrap items-center gap-2">
                <Action disabled={!snap || snap.status === "error"} onClick={sendDraft}>Enviar payload</Action>
                {draftError ? <span role="alert" className="text-sm text-danger">{draftError}</span> : <span className="text-xs text-muted-foreground">Si cumple el contrato, el frame lo ejecuta; si no, contesta FRAME_REJECTED con el motivo.</span>}
              </div>
            </div>
          </div>
          <div className="grid content-start gap-3 xl:col-span-5">
            <FrameSlotPreview id={frame} />
            <EventList entries={snap?.log ?? []} compact />
          </div>
        </div>
      )}
    </div>
  );
}

/** El mismo iframe que en la vista general (sólo hay un puente por frame). */
function FrameSlotPreview({ id }: { id: PortfolioFrameId }) {
  const { snapshots } = useEcosystem();
  const s = snapshots[id];
  return (
    <div className="rounded-lg border border-border bg-surface p-3 text-sm">
      <p className="eyebrow">Métricas</p>
      <dl className="mt-2 grid grid-cols-2 gap-2 font-mono text-xs">
        {[
          ["handshake", ms(s?.metrics.handshakeMs ?? null)],
          ["rtt latido", ms(s?.metrics.rttMs ?? null)],
          ["recibidos", s?.metrics.received ?? 0],
          ["enviados", s?.metrics.sent ?? 0],
          ["rechazados (host)", s?.metrics.rejected ?? 0],
          ["rechazados (frame)", s?.metrics.rejectedByFrame ?? 0],
          ["descartados (partición)", s?.metrics.dropped ?? 0],
          ["sección activa", s?.activeSection ?? "—"],
        ].map(([k, v]) => (
          <div key={String(k)} className="rounded-sm bg-surface-2 px-2 py-1.5">
            <dt className="text-subtle-foreground">{k}</dt>
            <dd className="text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">El iframe de {FRAME_META[id].label} se ve en la vista general del sistema.</p>
    </div>
  );
}

const STATUS_STYLE: Record<LogEntry["status"], string> = {
  ok: "text-foreground",
  local: "text-muted-foreground",
  rejected: "text-danger line-through decoration-danger/50",
  invalid: "text-danger",
  simulated: "text-warning",
};

/** Lista de eventos con payload desplegable. */
export function EventList({ entries, compact = false, frameOf }: { entries: LogEntry[]; compact?: boolean; frameOf?: (e: LogEntry) => PortfolioFrameId }) {
  return (
    <ol className={`overflow-y-auto rounded-lg border border-border bg-surface p-2 font-mono text-[0.6875rem] ${compact ? "max-h-[420px]" : "max-h-[560px]"}`} aria-label="Eventos, del más reciente al más antiguo">
      {entries.length === 0 ? <li className="px-2 py-3 text-subtle-foreground">Sin eventos todavía.</li> : null}
      {entries.map((e) => {
        const fid = frameOf?.(e);
        return (
          <li key={`${fid ?? ""}-${e.id}`} className="rounded-sm odd:bg-surface-2/60">
            <details>
              <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr_auto] gap-x-2 px-2 py-1.5 [&::-webkit-details-marker]:hidden">
                <span className={e.direction === "in" ? "text-ev-professional" : "text-primary-ink"}>
                  <span aria-hidden="true">{e.direction === "in" ? "←" : "→"}</span>
                  <span className="sr-only">{e.direction === "in" ? "entrante" : "saliente"}</span>
                </span>
                <span className="min-w-0">
                  {fid ? <span className="mr-1.5 rounded-sm px-1" style={{ background: `color-mix(in srgb, var(--brand-${fid}) 22%, transparent)` }}>{fid}</span> : null}
                  <span className={STATUS_STYLE[e.status]}>{e.type}</span>
                  <span className="ml-1.5 text-subtle-foreground">[{e.status}]</span>
                  {e.detail ? <span className="block truncate text-muted-foreground" title={e.detail}>{e.detail}</span> : null}
                </span>
                <span className="text-subtle-foreground">{e.at}</span>
              </summary>
              <div className="px-2 pb-2">
                {e.origin ? <p className="truncate text-subtle-foreground">origin {e.origin}</p> : null}
                {e.payload ? <pre tabIndex={0} className="mt-1 max-h-48 overflow-auto rounded-sm border border-border bg-background p-2 text-[0.625rem] leading-relaxed text-foreground">{e.payload}</pre> : <p className="text-subtle-foreground">Sin payload (evento local).</p>}
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

/** Flujo de eventos de todos los frames: filtros por frame, dirección y resultado, y búsqueda. */
export function EventStream() {
  const { snapshots, api } = useEcosystem();
  const [frame, setFrame] = useState<PortfolioFrameId | "all">("all");
  const [status, setStatus] = useState<LogEntry["status"] | "all">("all");
  const [direction, setDirection] = useState<"all" | "in" | "out">("all");
  const [query, setQuery] = useState("");

  const merged = useMemo(() => {
    const rows = FRAME_IDS.flatMap((id) => (snapshots[id]?.log ?? []).map((e) => ({ e, id })));
    // Orden cronológico inverso por marca horaria (hh:mm:ss.mmm del mismo día).
    rows.sort((x, y) => (x.e.at < y.e.at ? 1 : x.e.at > y.e.at ? -1 : 0));
    const q = query.trim().toLowerCase();
    return rows.filter(
      ({ e, id }) =>
        (frame === "all" || id === frame) &&
        (status === "all" || e.status === status) &&
        (direction === "all" || e.direction === direction) &&
        (!q || `${e.type} ${e.detail ?? ""} ${e.payload ?? ""}`.toLowerCase().includes(q)),
    );
  }, [snapshots, frame, status, direction, query]);
  const owner = new Map(merged.map(({ e, id }) => [e, id]));

  const select = "min-h-10 rounded-md border border-border-strong bg-background px-2 text-sm";
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs text-muted-foreground">
          Frame
          <select value={frame} onChange={(e) => setFrame(e.target.value as typeof frame)} className={select}>
            <option value="all">Todos</option>
            {FRAME_IDS.map((id) => <option key={id} value={id}>{FRAME_META[id].label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          Dirección
          <select value={direction} onChange={(e) => setDirection(e.target.value as typeof direction)} className={select}>
            <option value="all">Ambas</option>
            <option value="in">Frame → host</option>
            <option value="out">Host → frame</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          Resultado
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={select}>
            <option value="all">Todos</option>
            <option value="ok">Válidos</option>
            <option value="rejected">Rechazados por el host</option>
            <option value="invalid">Inválidos enviados</option>
            <option value="simulated">Simulaciones</option>
            <option value="local">Locales</option>
          </select>
        </label>
        <label className="grid min-w-48 flex-1 gap-1 text-xs text-muted-foreground">
          Buscar (tipo, detalle o payload)
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className={select} placeholder="FRAME_REJECTED, palette…" />
        </label>
        <button type="button" onClick={() => FRAME_IDS.forEach((id) => api(id)?.clearLog())} className="min-h-10 rounded-full border border-border-strong px-4 text-sm hover:bg-surface-2">
          Vaciar
        </button>
      </div>
      <p className="text-xs text-muted-foreground" role="status">{merged.length} eventos (máx. 120 por frame).</p>
      <EventList entries={merged.map((r) => r.e)} frameOf={(e) => owner.get(e)!} />
    </div>
  );
}
