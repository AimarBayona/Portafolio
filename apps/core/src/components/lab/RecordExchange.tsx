"use client";

import { decideRecordPush, FRAME_META, INITIAL_RECORD, isSharedRecord, type PortfolioFrameId, type SharedRecord } from "@portfolio/contracts";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useSettings } from "@/components/settings/SettingsProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/button";
import { useFrameBridge, type LogEntry } from "./useFrameBridge";

type Peer = "angular" | "react";
type Current = { record: SharedRecord; revision: number };
type Bridge = ReturnType<typeof useFrameBridge>;

const STORAGE_KEY = "portfolio-shared-record";
const PEERS: Peer[] = ["angular", "react"];
const other = (p: Peer): Peer => (p === "angular" ? "react" : "angular");

function readStored(): Current {
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null") as { record?: unknown; revision?: unknown } | null;
    if (parsed && isSharedRecord(parsed.record) && typeof parsed.revision === "number" && Number.isSafeInteger(parsed.revision) && parsed.revision >= 0)
      return { record: parsed.record, revision: parsed.revision };
  } catch {
    /* almacenamiento no disponible o corrupto: se parte del registro inicial */
  }
  return { record: { ...INITIAL_RECORD }, revision: 0 };
}

function store(current: Current) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* sin persistencia: el estado vive mientras dure la página */
  }
}

type Decision = { at: string; from: Peer | "nextjs"; status: "synced" | "rejected" | "conflict" | "queued"; detail: string };

/**
 * Host de la demostración Angular ↔ React. Los dos frames no se conocen: el host es la
 * única fuente de verdad del registro, valida cada propuesta (records.ts), resuelve la
 * concurrencia por revisión y difunde el resultado. Cortar el enlace con un frame usa la
 * partición real del puente (sus mensajes se descartan al llegar) y encola lo que el host
 * le debía enviar hasta reconectar.
 */
export function RecordExchange({ urls }: { urls: Record<Peer, string> }) {
  const { theme, palette, customSeed } = useTheme();
  const { appearance } = useSettings();
  const angularRef = useRef<HTMLIFrameElement>(null);
  const reactRef = useRef<HTMLIFrameElement>(null);
  const [current, setCurrent] = useState<Current>({ record: { ...INITIAL_RECORD }, revision: 0 });
  const currentRef = useRef(current);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [linkUp, setLinkUp] = useState<Record<Peer, boolean>>({ angular: true, react: true });
  const linkRef = useRef(linkUp);
  /** Frames a los que se debe el último estado porque su enlace estaba cortado. */
  const owed = useRef(new Set<Peer>());
  const bridges = useRef<Partial<Record<Peer, Bridge>>>({});

  // Estado persistido en sessionStorage: sobrevive a una recarga de la página.
  useEffect(() => {
    const stored = readStored();
    currentRef.current = stored;
    // Lectura única de una fuente externa al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrent(stored);
  }, []);

  const note = useCallback((d: Omit<Decision, "at">) => {
    const at = new Date().toLocaleTimeString("es-CO", { hour12: false });
    setDecisions((prev) => [{ ...d, at }, ...prev].slice(0, 30));
  }, []);

  const sendState = useCallback((to: Peer, status: "synced" | "rejected" | "conflict", reasons?: string[]) => {
    const b = bridges.current[to];
    if (!b || b.status !== "connected") return;
    const { record, revision } = currentRef.current;
    b.send({ type: "RECORD_STATE", frameId: to, record, revision, status, ...(reasons?.length ? { reasons } : {}) });
  }, []);

  const deliver = useCallback(
    (to: Peer) => {
      if (!linkRef.current[to]) {
        owed.current.add(to);
        return false;
      }
      sendState(to, "synced");
      return true;
    },
    [sendState],
  );

  const onPush = useCallback(
    (push: { frameId: PortfolioFrameId; record: Record<string, unknown>; baseRevision: number }) => {
      if (push.frameId !== "angular" && push.frameId !== "react") return;
      const from = push.frameId;
      const decision = decideRecordPush(currentRef.current, { record: push.record, baseRevision: push.baseRevision, from });
      if (decision.status !== "synced") {
        sendState(from, decision.status, decision.reasons);
        note({ from, status: decision.status, detail: decision.reasons.join(" ") });
        return;
      }
      const next = { record: decision.record, revision: decision.revision };
      currentRef.current = next;
      setCurrent(next);
      store(next);
      sendState(from, "synced");
      const delivered = deliver(other(from));
      note({
        from,
        status: delivered ? "synced" : "queued",
        detail: delivered ? `Revisión ${next.revision} aplicada y enviada a ${FRAME_META[other(from)].label}.` : `Revisión ${next.revision} aplicada; ${FRAME_META[other(from)].label} está sin enlace: queda pendiente.`,
      });
    },
    [deliver, note, sendState],
  );

  const common = { theme, palette, custom: customSeed, appearance, syncHash: false, initialSection: "exchange", onRecordPush: onPush } as const;
  const angular = useFrameBridge({ ...common, frameId: "angular", src: urls.angular, iframeRef: angularRef });
  const react = useFrameBridge({ ...common, frameId: "react", src: urls.react, iframeRef: reactRef });
  useEffect(() => {
    bridges.current = { angular, react };
  });

  // Al conectar (o reconectar) un frame, recibe el estado vigente.
  const angularStatus = angular.status;
  const reactStatus = react.status;
  useEffect(() => {
    if (angularStatus === "connected") deliver("angular");
  }, [angularStatus, deliver]);
  useEffect(() => {
    if (reactStatus === "connected") deliver("react");
  }, [reactStatus, deliver]);

  const toggleLink = (peer: Peer) => {
    const up = !linkRef.current[peer];
    linkRef.current = { ...linkRef.current, [peer]: up };
    setLinkUp(linkRef.current);
    bridges.current[peer]?.setPartition(!up);
    if (up && owed.current.delete(peer)) {
      sendState(peer, "synced");
      note({ from: "nextjs", status: "synced", detail: `Enlace con ${FRAME_META[peer].label} restablecido: se entrega la revisión ${currentRef.current.revision} pendiente.` });
    }
  };

  const reset = () => {
    const next = { record: { ...INITIAL_RECORD }, revision: currentRef.current.revision + 1 };
    currentRef.current = next;
    setCurrent(next);
    store(next);
    PEERS.forEach(deliver);
    note({ from: "nextjs", status: "synced", detail: `El host restableció el registro inicial (revisión ${next.revision}).` });
  };

  const recordLog = (b: Bridge, peer: Peer) => b.log.filter((e) => e.type.startsWith("RECORD")).map((e) => ({ ...e, peer }));
  const log: (LogEntry & { peer: Peer })[] = [...recordLog(angular, "angular"), ...recordLog(react, "react")].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-2">
        {PEERS.map((peer) => {
          const b = peer === "angular" ? angular : react;
          return (
            <ExchangeFrame
              key={peer}
              peer={peer}
              bridge={b}
              iframeRef={peer === "angular" ? angularRef : reactRef}
              src={urls[peer]}
              linkUp={linkUp[peer]}
              onToggleLink={() => toggleLink(peer)}
            />
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section aria-labelledby="host-state" className="min-w-0 rounded-lg border border-border bg-surface lg:col-span-5">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h3 id="host-state" className="eyebrow">Fuente de verdad · host Next.js</h3>
            <span className="font-mono text-xs text-foreground">revisión {current.revision}</span>
          </header>
          <pre tabIndex={0} aria-label="Registro vigente en JSON" className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed text-foreground">
            {JSON.stringify(current.record, null, 2)}
          </pre>
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
            <Button variant="outline" onClick={reset}>
              Restablecer registro
            </Button>
            <span className="text-xs text-muted-foreground">Persistido en sessionStorage: sobrevive a una recarga.</span>
          </div>
        </section>

        <section aria-labelledby="host-decisions" className="min-w-0 rounded-lg border border-border bg-surface lg:col-span-7">
          <header className="border-b border-border px-4 py-3">
            <h3 id="host-decisions" className="eyebrow">Decisiones del host</h3>
          </header>
          <ol aria-live="polite" className="grid max-h-72 gap-1 overflow-y-auto p-2 text-sm">
            {decisions.length === 0 ? <li className="px-2 py-3 text-muted-foreground">Todavía no hay cambios. Edita el registro en Angular y pulsa «Enviar a React».</li> : null}
            {decisions.map((d, i) => (
              <li key={`${d.at}-${i}`} className="grid grid-cols-[auto_1fr] gap-x-3 rounded-sm px-2 py-1.5 odd:bg-surface-2/60">
                <span className={`font-mono text-xs ${d.status === "synced" ? "text-success" : d.status === "queued" ? "text-warning" : "text-danger"}`}>{STATUS_TEXT[d.status]}</span>
                <span className="min-w-0 text-foreground">
                  <span className="font-medium">{FRAME_META[d.from].label}</span> · {d.detail}
                  <span className="block font-mono text-[0.6875rem] text-subtle-foreground">{d.at}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="record-bus" className="rounded-lg border border-border bg-surface">
        <header className="border-b border-border px-4 py-3">
          <h3 id="record-bus" className="eyebrow">Mensajes RECORD_* (payload real)</h3>
        </header>
        <ol className="grid max-h-96 overflow-y-auto p-2 font-mono text-[0.6875rem]">
          {log.length === 0 ? <li className="px-2 py-3 text-subtle-foreground">Sin mensajes todavía.</li> : null}
          {log.map((e) => (
            <li key={`${e.peer}-${e.id}`} className="rounded-sm odd:bg-surface-2/60">
              <details>
                <summary className="grid cursor-pointer list-none grid-cols-[auto_auto_1fr] gap-x-2 px-2 py-1.5 [&::-webkit-details-marker]:hidden">
                  <span className={e.status === "rejected" ? "text-danger" : e.direction === "in" ? "text-ev-professional" : "text-primary-ink"}>
                    {e.direction === "in" ? `${FRAME_META[e.peer].label} → host` : `host → ${FRAME_META[e.peer].label}`}
                  </span>
                  <span className="text-foreground">{e.type}</span>
                  <span className="truncate text-muted-foreground">
                    {e.detail} · {e.at}
                  </span>
                </summary>
                {e.payload ? <pre className="mx-2 mb-2 max-h-56 overflow-auto rounded-sm border border-border bg-background p-2 text-[0.625rem] leading-relaxed text-foreground">{e.payload}</pre> : null}
              </details>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const STATUS_TEXT: Record<Decision["status"], string> = { synced: "aplicado", rejected: "rechazado", conflict: "conflicto", queued: "pendiente" };

function ExchangeFrame({
  peer,
  bridge,
  iframeRef,
  src,
  linkUp,
  onToggleLink,
}: {
  peer: Peer;
  bridge: Bridge;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  src: string;
  linkUp: boolean;
  onToggleLink: () => void;
}) {
  const meta = FRAME_META[peer];
  const live = bridge.status === "connected" || bridge.status === "disconnected";
  return (
    <section aria-label={`${meta.label} ${meta.version}`} className="min-w-0 overflow-hidden rounded-lg border border-border bg-background" style={{ borderTopColor: `var(--brand-${peer})`, borderTopWidth: 2 }}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2">
        <p className="flex items-center gap-2 text-sm" role="status" aria-live="polite">
          <span aria-hidden="true" className={`size-2 rounded-full ${!linkUp ? "bg-warning" : bridge.status === "connected" ? "bg-success" : bridge.status === "connecting" ? "animate-pulse bg-warning" : "bg-danger"}`} />
          <span className="font-medium text-foreground">
            {meta.label} {meta.version}
          </span>
          <span className="text-muted-foreground">{!linkUp ? "· enlace cortado" : bridge.status === "connected" ? "· conectado" : bridge.status === "connecting" ? "· conectando…" : "· sin conexión"}</span>
        </p>
        <label className="inline-flex min-h-9 items-center gap-2 text-sm text-foreground">
          <input type="checkbox" role="switch" checked={!linkUp} onChange={onToggleLink} className="size-4 accent-[var(--color-primary)]" />
          Cortar enlace
        </label>
      </header>
      <div className="relative">
        {bridge.status !== "error" ? (
          <iframe
            key={bridge.attempt}
            ref={iframeRef}
            src={src}
            title={`${meta.label}: editor del registro compartido`}
            sandbox="allow-scripts allow-same-origin allow-forms"
            referrerPolicy="strict-origin-when-cross-origin"
            className={`block w-full border-0 transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`}
            style={{ height: bridge.height ? `${bridge.height}px` : 560, minHeight: 420 }}
          />
        ) : (
          <div role="alert" className="grid min-h-[420px] place-content-center gap-3 p-6 text-center">
            <p className="eyebrow">{meta.label} no disponible</p>
            <p className="mx-auto max-w-sm text-sm text-foreground">{bridge.lastError}</p>
            <div>
              <Button onClick={bridge.retry}>Reintentar</Button>
            </div>
          </div>
        )}
        {bridge.status === "connecting" ? (
          <div className="absolute inset-0 grid content-start gap-3 p-6" aria-hidden="true">
            <div className="skeleton h-4 w-32 rounded-sm" />
            <div className="skeleton h-9 w-2/3 rounded-md" />
            <div className="skeleton h-48 rounded-lg" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
