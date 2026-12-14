"use client";

import { FRAME_IDS, FRAME_META, type PortfolioFrameId } from "@portfolio/contracts";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrameBridge, type BridgeMetrics, type FrameStatus, type LogEntry } from "@/components/lab/useFrameBridge";
import { useSettings } from "@/components/settings/SettingsProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { FRAME_HANDSHAKE_TIMEOUT_MS, FRAME_URLS } from "@/config/site";

type Bridge = ReturnType<typeof useFrameBridge>;
export type FrameApi = Pick<Bridge, "retry" | "probe" | "send" | "sendRaw" | "setPartition" | "unload" | "clearLog" | "navigate">;

/** Estado observable de un frame montado en el Cockpit (todo procede de su puente real). */
export type FrameSnapshot = {
  status: FrameStatus;
  attempt: number;
  metrics: BridgeMetrics;
  log: LogEntry[];
  sections: { id: string; label: string }[];
  activeSection: string | null;
  lastError: string | null;
  partitioned: boolean;
  origin: string;
};

type EcosystemValue = {
  mounted: Record<PortfolioFrameId, boolean>;
  setMounted: (id: PortfolioFrameId, on: boolean) => void;
  snapshots: Partial<Record<PortfolioFrameId, FrameSnapshot>>;
  api: (id: PortfolioFrameId) => FrameApi | undefined;
  timeouts: Record<PortfolioFrameId, number>;
  setTimeoutMs: (id: PortfolioFrameId, ms: number) => void;
};

const EcosystemContext = createContext<EcosystemValue | null>(null);

export function useEcosystem() {
  const ctx = use(EcosystemContext);
  if (!ctx) throw new Error("useEcosystem requiere <EcosystemProvider>");
  return ctx;
}

const allFrames = <T,>(value: T) => Object.fromEntries(FRAME_IDS.map((id) => [id, value])) as Record<PortfolioFrameId, T>;

/**
 * Registro de los puentes del Cockpit. Ningún frame se carga hasta que el visitante lo
 * monta (la página no descarga cuatro aplicaciones sin pedirlo). Cada `FrameSlot` usa el
 * mismo `useFrameBridge` que /lab/[framework]: no existe un segundo sistema de comunicación.
 */
export function EcosystemProvider({ children }: { children: ReactNode }) {
  const [mounted, setMountedState] = useState(() => allFrames(false));
  const [snapshots, setSnapshots] = useState<Partial<Record<PortfolioFrameId, FrameSnapshot>>>({});
  const [timeouts, setTimeouts] = useState(() => allFrames(FRAME_HANDSHAKE_TIMEOUT_MS));
  const apis = useRef<Partial<Record<PortfolioFrameId, FrameApi>>>({});

  const setMounted = useCallback((id: PortfolioFrameId, on: boolean) => {
    setMountedState((m) => ({ ...m, [id]: on }));
    if (!on) {
      delete apis.current[id];
      setSnapshots((s) => {
        const next = { ...s };
        delete next[id];
        return next;
      });
    }
  }, []);
  const publish = useCallback((id: PortfolioFrameId, snap: FrameSnapshot, api: FrameApi) => {
    apis.current[id] = api;
    setSnapshots((s) => ({ ...s, [id]: snap }));
  }, []);
  const setTimeoutMs = useCallback((id: PortfolioFrameId, ms: number) => setTimeouts((t) => ({ ...t, [id]: ms })), []);
  const api = useCallback((id: PortfolioFrameId) => apis.current[id], []);

  const value = useMemo(() => ({ mounted, setMounted, snapshots, api, timeouts, setTimeoutMs }), [mounted, setMounted, snapshots, api, timeouts, setTimeoutMs]);
  return (
    <EcosystemContext value={value}>
      <PublishContext value={publish}>{children}</PublishContext>
    </EcosystemContext>
  );
}

const PublishContext = createContext<((id: PortfolioFrameId, snap: FrameSnapshot, api: FrameApi) => void) | null>(null);

/** Un microfrontend vivo dentro del Cockpit: iframe real + puente real, publicado en el registro. */
export function FrameSlot({ id, height = 300 }: { id: PortfolioFrameId; height?: number }) {
  const publish = use(PublishContext)!;
  const { timeouts } = useEcosystem();
  const { theme, palette, customSeed } = useTheme();
  const { appearance } = useSettings();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const src = FRAME_URLS[id];
  const b = useFrameBridge({ frameId: id, src, theme, palette, custom: customSeed, iframeRef, appearance, handshakeTimeoutMs: timeouts[id], syncHash: false });
  const { retry, probe, send, sendRaw, setPartition, unload, clearLog, navigate } = b;

  useEffect(() => {
    publish(
      id,
      { status: b.status, attempt: b.attempt, metrics: b.metrics, log: b.log, sections: b.sections, activeSection: b.activeSection, lastError: b.lastError, partitioned: b.partitioned, origin: b.origin },
      { retry, probe, send, sendRaw, setPartition, unload, clearLog, navigate },
    );
  }, [publish, id, b.status, b.attempt, b.metrics, b.log, b.sections, b.activeSection, b.lastError, b.partitioned, b.origin, retry, probe, send, sendRaw, setPartition, unload, clearLog, navigate]);

  return (
    <div className="relative overflow-hidden rounded-md border border-border bg-background" style={{ height, borderTop: `2px solid var(--brand-${id})` }}>
      <iframe
        key={b.attempt}
        ref={iframeRef}
        src={src}
        title={`${FRAME_META[id].label} en el Cockpit`}
        sandbox="allow-scripts allow-same-origin allow-forms"
        referrerPolicy="strict-origin-when-cross-origin"
        className="block h-full w-full border-0"
      />
    </div>
  );
}
