"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import type { Journey, MapDomain, MapEdge, MapEvidence, MapNode } from "@portfolio/content";
import { SequenceDiagram } from "./SequenceDiagram";

type Props = {
  domains: MapDomain[];
  nodes: MapNode[];
  edges: MapEdge[];
  journeys: Journey[];
  evidenceLabels: Record<MapEvidence, string>;
  /** id de proyecto → nombre, para enlazar la ficha. */
  projectNames: Record<string, string>;
  /** Nodos a resaltar cuando no hay selección ni recorrido (la etapa activa del ciclo de vida). */
  highlight?: string[];
  highlightLabel?: string;
};

// ── Geometría (unidades del viewBox; el SVG escala con el contenedor) ──
const W = 1280;
const NODE_W = 166;
const NODE_H = 58;
const FLOW_TOP = 56;
const FLOW_GAP = 72;
const LANE_TOP = 300;
const LANE_H = 62;
const LANE_NODE_W = 210;
const LANE_NODE_H = 42;
const LANE_X0 = 200;
const LANE_STEP = 226;

type Box = { x: number; y: number; w: number; h: number; col: number; lane: boolean };

const EV_COLOR: Record<MapEvidence, string> = {
  professional: "var(--color-evidence-professional)",
  complementary: "var(--color-evidence-complementary)",
  skill: "var(--color-evidence-skill)",
  demo: "var(--color-evidence-demo)",
  reference: "var(--color-text-subtle)",
};

const EV_ORDER: MapEvidence[] = ["professional", "complementary", "skill", "demo", "reference"];
const ZOOMS = [1, 1.25, 1.5] as const;

function layout(domains: MapDomain[], nodes: MapNode[]) {
  const flow = domains.filter((d) => d.placement === "flow");
  const lanes = domains.filter((d) => d.placement === "lane");
  const colW = W / flow.length;
  const boxes = new Map<string, Box>();
  flow.forEach((d, c) => {
    nodes
      .filter((n) => n.domain === d.id)
      .forEach((n, i) => boxes.set(n.id, { x: c * colW + (colW - NODE_W) / 2, y: FLOW_TOP + i * FLOW_GAP, w: NODE_W, h: NODE_H, col: c, lane: false }));
  });
  lanes.forEach((d, l) => {
    nodes
      .filter((n) => n.domain === d.id)
      .forEach((n, j) => boxes.set(n.id, { x: LANE_X0 + j * LANE_STEP, y: LANE_TOP + l * LANE_H + (LANE_H - LANE_NODE_H) / 2, w: LANE_NODE_W, h: LANE_NODE_H, col: 100 + j, lane: true }));
  });
  const height = LANE_TOP + lanes.length * LANE_H + 12;
  return { flow, lanes, colW, boxes, height };
}

/** Curva entre cajas: horizontal si cambian de columna, vertical si comparten columna. */
function edgePath(a: Box, b: Box) {
  if (a.col === b.col) {
    const down = b.y > a.y;
    const x = a.x + a.w / 2;
    const y1 = down ? a.y + a.h : a.y;
    const y2 = down ? b.y : b.y + b.h;
    return { d: `M${x} ${y1} L${x} ${y2}`, mx: x + 6, my: (y1 + y2) / 2 };
  }
  const forward = b.x > a.x;
  const x1 = forward ? a.x + a.w : a.x;
  const x2 = forward ? b.x : b.x + b.w;
  const y1 = a.y + a.h / 2;
  const y2 = b.y + b.h / 2;
  const k = Math.max(30, Math.abs(x2 - x1) / 2);
  return { d: `M${x1} ${y1} C${x1 + (forward ? k : -k)} ${y1} ${x2 - (forward ? k : -k)} ${y2} ${x2} ${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 - 6 };
}

const key = (e: MapEdge) => `${e.from}>${e.to}`;
const KIND_LABEL: Record<MapEdge["kind"], string> = { sync: "síncrona", async: "asíncrona", flow: "secuencia de trabajo" };

type Selection = { kind: "node" | "edge"; id: string } | null;

/** Parte una etiqueta en dos líneas por el espacio más cercano al centro (sin medir el DOM). */
function wrap(label: string, max = 19): [string] | [string, string] {
  if (label.length <= max) return [label];
  const mid = label.length / 2;
  let cut = -1;
  for (let i = 0; i < label.length; i++) if (label[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return cut < 0 ? [label] : [label.slice(0, cut), label.slice(cut + 1)];
}

export function FullStackExplorer({ domains, nodes, edges, journeys, evidenceLabels, projectNames, highlight, highlightLabel }: Props) {
  const uid = useId().replace(/:/g, "");
  const { flow, lanes, colW, boxes, height } = useMemo(() => layout(domains, nodes), [domains, nodes]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  // Orden izquierda → derecha de las líneas de vida en la vista de secuencia.
  const order = useMemo(() => {
    const d = new Map(domains.map((x, i) => [x.id, i]));
    return new Map(nodes.map((n, i) => [n.id, (d.get(n.domain) ?? 0) * 100 + i]));
  }, [domains, nodes]);

  const [sel, setSel] = useState<Selection>(null);
  const [view, setView] = useState<"map" | "sequence">("map");
  const [journeyId, setJourneyId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState<Set<MapEvidence>>(new Set());
  const [zoom, setZoom] = useState<(typeof ZOOMS)[number]>(1);

  const journey = journeys.find((j) => j.id === journeyId) ?? null;
  const current = journey ? journey.steps[Math.min(step, journey.steps.length - 1)]! : null;
  const last = journey ? journey.steps.length - 1 : 0;

  // Reproducción del recorrido: un paso cada 2,4 s; se detiene al final.
  useEffect(() => {
    if (!playing || !journey) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= last) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 2400);
    return () => window.clearInterval(id);
  }, [playing, journey, last]);

  // Foco: el paso del recorrido o el nodo seleccionado con sus vecinos.
  // (El React Compiler memoiza este cálculo; no hace falta useMemo manual.)
  const focus = (() => {
    if (current) return { nodes: new Set(current.nodes), edges: new Set(current.edges), primary: new Set(current.nodes) };
    if (sel?.kind === "node") {
      const rel = edges.filter((e) => e.from === sel.id || e.to === sel.id);
      return { nodes: new Set([sel.id, ...rel.flatMap((e) => [e.from, e.to])]), edges: new Set(rel.map(key)), primary: new Set([sel.id]) };
    }
    if (sel?.kind === "edge") {
      const [from, to] = sel.id.split(">") as [string, string];
      return { nodes: new Set([from, to]), edges: new Set([sel.id]), primary: new Set([from, to]) };
    }
    if (highlight?.length) {
      const set = new Set(highlight);
      return { nodes: set, edges: new Set(edges.filter((e) => set.has(e.from) && set.has(e.to)).map(key)), primary: set };
    }
    return null;
  })();

  // Luz ambiental: se centra en lo que se está explorando.
  const glow = (() => {
    if (!focus) return null;
    const bs = [...focus.primary].map((id) => boxes.get(id)).filter((b): b is Box => Boolean(b));
    if (!bs.length) return null;
    return { x: bs.reduce((s, b) => s + b.x + b.w / 2, 0) / bs.length, y: bs.reduce((s, b) => s + b.y + b.h / 2, 0) / bs.length };
  })();

  const chooseJourney = (id: string | null) => {
    setJourneyId(id);
    setStep(0);
    setPlaying(false);
    setSel(null);
    if (!id) setView("map");
  };

  const select = (next: NonNullable<Selection>) => {
    if (journey) chooseJourney(null);
    setSel((s) => (s?.kind === next.kind && s.id === next.id ? null : next));
  };

  const onNodeKey = (e: KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select({ kind: "node", id });
    } else if (e.key === "Escape") setSel(null);
  };

  const toggleEvidence = (ev: MapEvidence) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(ev)) next.delete(ev);
      else next.add(ev);
      return next;
    });

  const node = sel?.kind === "node" ? byId.get(sel.id) : undefined;
  const edge = sel?.kind === "edge" ? edges.find((e) => key(e) === sel.id) : undefined;
  const stepContracts = current ? edges.filter((e) => current.edges.includes(key(e)) && e.contract) : [];
  const counts = EV_ORDER.map((ev) => ({ ev, n: nodes.filter((x) => x.evidence === ev).length })).filter((c) => c.n > 0);

  const segBtn = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-[background-color,color] duration-200 ${
      active ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
    }`;

  return (
    <div className="surface-elevated overflow-hidden rounded-xl">
      {/* Barra de modos: exploración libre o un recorrido */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-2">
        <div role="group" aria-label="Modo del mapa" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1">
          <button type="button" aria-pressed={!journey} onClick={() => chooseJourney(null)} className={segBtn(!journey)}>
            Explorar dependencias
          </button>
          {journeys.map((j) => (
            <button key={j.id} type="button" aria-pressed={journeyId === j.id} onClick={() => chooseJourney(j.id)} className={segBtn(journeyId === j.id)}>
              {j.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Zoom del mapa" className="flex items-center gap-1 pr-1">
          <button type="button" aria-label="Reducir" data-tip="Reducir zoom" disabled={zoom === ZOOMS[0]} onClick={() => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)]!)} className="grid size-9 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2 disabled:opacity-40">
            −
          </button>
          <span className="w-12 text-center font-mono text-xs text-muted-foreground" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Ampliar" data-tip="Ampliar zoom" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)]!)} className="grid size-9 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2 disabled:opacity-40">
            +
          </button>
        </div>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {/* Filtro por evidencia */}
          <div role="group" aria-label="Mostrar por respaldo" className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
            {counts.map(({ ev, n }) => {
              const on = !hidden.has(ev);
              return (
                <button
                  key={ev}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleEvidence(ev)}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs transition-[opacity,border-color] duration-200 ${on ? "border-border-strong text-foreground" : "border-border text-muted-foreground opacity-60"}`}
                >
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: EV_COLOR[ev], outline: ev === "reference" ? "1px dashed currentColor" : undefined }} />
                  {evidenceLabels[ev]}
                  <span className="font-mono text-subtle-foreground">{n}</span>
                </button>
              );
            })}
          </div>

          {journey ? (
            <div role="group" aria-label="Vista del recorrido" className="flex items-center gap-1 border-b border-border px-4 py-2">
              <span className="mr-2 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted-foreground">Vista</span>
              {(
                [
                  ["map", "Arquitectura"],
                  ["sequence", "Secuencia"],
                ] as const
              ).map(([v, label]) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={segBtn(view === v)}>
                  {label}
                </button>
              ))}
              <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">{view === "map" ? "Quién se comunica con quién" : "Qué ocurre y en qué orden"}</span>
            </div>
          ) : null}

          {journey && view === "sequence" ? (
            <SequenceDiagram
              journey={journey}
              step={step}
              onStep={(i) => {
                setPlaying(false);
                setStep(i);
              }}
              edges={edges}
              byId={byId}
              order={order}
              evColor={EV_COLOR}
              uid={uid}
            />
          ) : (
          /* Lienzo: desplazamiento horizontal = pan; el zoom amplía el ancho mínimo. */
          <div className="surface-technical overflow-x-auto" tabIndex={-1}>
            <svg
              viewBox={`0 0 ${W} ${height}`}
              role="group"
              aria-label="Mapa de arquitectura Full Stack. Cada nodo es un botón; selecciónalo para ver sus dependencias."
              className="block h-auto"
              style={{ width: `${zoom * 100}%`, minWidth: `${Math.round(960 * zoom)}px` }}
            >
              <defs>
                {(["base", "active"] as const).map((v) => (
                  <marker key={v} id={`${uid}-arrow-${v}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10 z" fill={v === "active" ? "var(--color-primary-ink)" : "var(--color-border-strong)"} />
                  </marker>
                ))}
                <radialGradient id={`${uid}-glow`}>
                  <stop offset="0" stopColor="var(--color-primary)" stopOpacity="0.22" />
                  <stop offset="1" stopColor="var(--color-primary)" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Luz ambiental sobre la zona explorada (sólo transform/opacity). */}
              <circle
                cx={0}
                cy={0}
                r={230}
                fill={`url(#${uid}-glow)`}
                opacity={glow ? 1 : 0}
                pointerEvents="none"
                style={{ transform: `translate(${glow?.x ?? W / 2}px, ${glow?.y ?? height / 2}px)`, transition: "transform 600ms var(--motion-ease-out), opacity 400ms var(--motion-ease)" }}
              />

              {/* Columnas del recorrido principal */}
              {flow.map((d, c) => (
                <g key={d.id}>
                  {c > 0 ? <line x1={c * colW} x2={c * colW} y1={14} y2={LANE_TOP - 18} stroke="var(--color-border)" strokeDasharray="2 6" /> : null}
                  <text x={c * colW + colW / 2} y={30} textAnchor="middle" className="fill-[var(--color-text-muted)] font-mono text-[11px] uppercase tracking-[0.08em]">
                    {String(c + 1).padStart(2, "0")} · {d.label}
                  </text>
                </g>
              ))}

              {/* Bandas transversales */}
              {lanes.map((d, l) => (
                <g key={d.id}>
                  <rect x={8} y={LANE_TOP + l * LANE_H + 4} width={W - 16} height={LANE_H - 8} rx={12} fill="var(--color-surface-2)" opacity={0.55} />
                  <text x={28} y={LANE_TOP + l * LANE_H + LANE_H / 2 + 4} className="fill-[var(--color-text-muted)] font-mono text-[11px] uppercase tracking-[0.08em]">
                    {d.label}
                  </text>
                </g>
              ))}

              {/* Aristas */}
              {edges.map((e) => {
                const a = boxes.get(e.from);
                const b = boxes.get(e.to);
                if (!a || !b) return null;
                const { d, mx, my } = edgePath(a, b);
                const k = key(e);
                const on = focus?.edges.has(k) ?? false;
                const dimmed = (focus && !on) || hidden.has(byId.get(e.from)!.evidence) || hidden.has(byId.get(e.to)!.evidence);
                const isSel = sel?.kind === "edge" && sel.id === k;
                return (
                  // Clic sobre la arista: abre su contrato. Con teclado se llega desde «Conexiones» del nodo.
                  <g key={k} className={`map-edge transition-opacity duration-300 ${on ? "is-on" : ""}`} opacity={dimmed ? 0.12 : 1} onClick={() => select({ kind: "edge", id: k })}>
                    <path d={d} fill="none" stroke="transparent" strokeWidth={16} pointerEvents="stroke" className="cursor-pointer" />
                    <path
                      d={d}
                      fill="none"
                      stroke={on ? "var(--color-primary-ink)" : "var(--color-border-strong)"}
                      strokeWidth={isSel ? 3 : on ? 2.2 : 1.3}
                      strokeDasharray={e.kind === "async" ? "6 5" : e.kind === "flow" ? "2 5" : undefined}
                      markerEnd={`url(#${uid}-arrow-${on ? "active" : "base"})`}
                      className={`map-edge-line pointer-events-none ${on ? "map-edge-live" : ""}`}
                    />
                    {on && e.label ? (
                      <text x={mx} y={my} textAnchor="middle" className="fill-[var(--color-primary-ink)] font-mono text-[10px]" paintOrder="stroke" stroke="var(--color-background)" strokeWidth={4}>
                        {e.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Nodos */}
              {nodes.map((n) => {
                const b = boxes.get(n.id);
                if (!b) return null;
                const isPrimary = focus?.primary.has(n.id) ?? false;
                const related = focus?.nodes.has(n.id) ?? false;
                const off = hidden.has(n.evidence);
                const dim = off || (focus && !related);
                const ref = n.evidence === "reference";
                const techLine = n.tech.slice(0, 2).join(" · ");
                const lines = wrap(n.label);
                // Texto visible = nombre accesible (WCAG 2.5.3): la línea técnica forma parte de ambos.
                const shownTech = !b.lane && techLine && lines.length === 1 ? (techLine.length > 24 ? `${techLine.slice(0, 23)}…` : techLine) : null;
                return (
                  <g
                    key={n.id}
                    role="button"
                    tabIndex={off ? -1 : 0}
                    aria-pressed={sel?.kind === "node" && sel.id === n.id}
                    aria-label={`${n.label}${shownTech ? ` ${shownTech}` : ""}. ${evidenceLabels[n.evidence]}.`}
                    onClick={() => !off && select({ kind: "node", id: n.id })}
                    onKeyDown={(e) => onNodeKey(e, n.id)}
                    className="map-node cursor-pointer outline-none transition-opacity duration-300"
                    opacity={dim ? 0.22 : 1}
                  >
                    <rect
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={10}
                      fill={isPrimary ? "var(--color-primary-soft)" : ref ? "var(--color-background)" : "var(--color-surface)"}
                      stroke={isPrimary ? "var(--color-primary-ink)" : related ? "var(--color-text)" : "var(--color-border-strong)"}
                      strokeWidth={isPrimary ? 2 : 1.2}
                      strokeDasharray={ref ? "4 3" : undefined}
                      className="map-node-box"
                    />
                    <circle cx={b.x + 13} cy={b.y + (b.lane ? b.h / 2 : 17)} r={4} fill={EV_COLOR[n.evidence]} />
                    {b.lane ? (
                      <text x={b.x + 24} y={b.y + b.h / 2 + 4} className="fill-[var(--color-text)] text-[12.5px] font-semibold">
                        {n.label}
                      </text>
                    ) : (
                      <text x={b.x + 24} y={b.y + 21} className="fill-[var(--color-text)] text-[12.5px] font-semibold">
                        {lines.map((line, i) => (
                          <tspan key={i} x={b.x + 24} dy={i === 0 ? 0 : 15}>
                            {i < lines.length - 1 ? `${line} ` : line}
                          </tspan>
                        ))}
                      </text>
                    )}
                    {shownTech ? (
                      <text x={b.x + 24} y={b.y + 40} className="fill-[var(--color-text-muted)] font-mono text-[10px]">
                        {` ${shownTech}`}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
          )}

          {/* Leyenda */}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground" aria-label="Leyenda del mapa">
            <li className="flex items-center gap-2">
              <svg width="28" height="6" aria-hidden="true"><line x1="0" y1="3" x2="28" y2="3" stroke="currentColor" strokeWidth="1.5" /></svg>Llamada síncrona
            </li>
            <li className="flex items-center gap-2">
              <svg width="28" height="6" aria-hidden="true"><line x1="0" y1="3" x2="28" y2="3" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 5" /></svg>Mensaje asíncrono
            </li>
            <li className="flex items-center gap-2">
              <svg width="28" height="6" aria-hidden="true"><line x1="0" y1="3" x2="28" y2="3" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 5" /></svg>Secuencia de trabajo
            </li>
            <li className="flex items-center gap-2">
              <svg width="18" height="12" aria-hidden="true"><rect x="1" y="1" width="16" height="10" rx="3" fill="none" stroke="currentColor" strokeDasharray="3 2" /></svg>Borde discontinuo: arquitectura de referencia, no acreditada
            </li>
          </ul>
        </div>

        {/* Inspector */}
        <aside aria-label="Inspector del mapa" className="border-t border-border bg-background/60 xl:border-l xl:border-t-0">
          <div aria-live="polite" className="p-5">
            {journey && current ? (
              <div key={`${journey.id}-${step}`} className="pf-enter">
                <p className="eyebrow">
                  {journey.label} · paso {step + 1} de {journey.steps.length}
                </p>
                <p className="mt-2 text-lg font-semibold leading-snug text-foreground">{current.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground">{current.detail}</p>
                {current.sample ? (
                  <figure className="mt-4">
                    <figcaption className="eyebrow">{current.sample.label}</figcaption>
                    <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-[0.6875rem] leading-relaxed text-foreground">{current.sample.code}</pre>
                  </figure>
                ) : null}
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Nodos de este paso">
                  {current.nodes.map((id) => {
                    const n = byId.get(id);
                    return n ? (
                      <li key={id} className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs text-foreground">
                        <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: EV_COLOR[n.evidence] }} />
                        {n.label}
                      </li>
                    ) : null;
                  })}
                </ul>
                {stepContracts.length ? (
                  <div className="mt-4">
                    <p className="eyebrow">Contratos de este paso</p>
                    <ul className="mt-1 grid gap-1">
                      {stepContracts.map((e) => (
                        <li key={key(e)}>
                          <button type="button" onClick={() => select({ kind: "edge", id: key(e) })} className="link-draw text-left text-sm text-foreground">
                            {byId.get(e.from)?.label} → {byId.get(e.to)?.label}
                            <span className="text-muted-foreground"> · {e.contract!.via}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : edge ? (
              <EdgeInspector edge={edge} byId={byId} evidenceLabels={evidenceLabels} onNode={(id) => setSel({ kind: "node", id })} />
            ) : node ? (
              <div key={node.id} className="pf-enter">
                <p className="eyebrow">{domains.find((d) => d.id === node.domain)?.label}</p>
                <p className="mt-2 text-lg font-semibold leading-snug text-foreground">{node.label}</p>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-border px-2.5 py-0.5 text-xs text-foreground">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: EV_COLOR[node.evidence] }} />
                  {evidenceLabels[node.evidence]}
                </p>
                <dl className="mt-4 grid gap-3 text-sm">
                  {[
                    ["Responsabilidad", node.responsibility],
                    ["Recibe", node.receives],
                    ["Produce", node.produces],
                    ["Cómo se prueba", node.testing],
                    ["Riesgos", node.risks],
                    ["Respaldo", node.basis],
                  ].map(([k, v]) =>
                    v && v !== "—" ? (
                      <div key={k}>
                        <dt className="eyebrow">{k}</dt>
                        <dd className="mt-1 leading-relaxed text-foreground">{v}</dd>
                      </div>
                    ) : null,
                  )}
                  {node.tech.length ? (
                    <div>
                      <dt className="eyebrow">Tecnologías</dt>
                      <dd className="mt-1 flex flex-wrap gap-1.5">
                        {node.tech.map((t) => (
                          <span key={t} className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
                            {t}
                          </span>
                        ))}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="eyebrow">Conexiones</dt>
                    <dd className="mt-1">
                      <ul className="grid gap-1">
                        {edges
                          .filter((e) => e.from === node.id || e.to === node.id)
                          .map((e) => {
                            const out = e.from === node.id;
                            const other = byId.get(out ? e.to : e.from)!;
                            return (
                              <li key={key(e)} className="flex flex-wrap items-baseline gap-x-2">
                                <button type="button" onClick={() => setSel({ kind: "node", id: other.id })} className="link-draw text-left text-foreground">
                                  <span aria-hidden="true" className="font-mono text-xs text-subtle-foreground">{out ? "→ " : "← "}</span>
                                  <span className="sr-only">{out ? "Hacia " : "Desde "}</span>
                                  {other.label}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSel({ kind: "edge", id: key(e) })}
                                  aria-label={`Ver la conexión ${byId.get(e.from)!.label} → ${byId.get(e.to)!.label}`}
                                  className="link-draw text-xs text-muted-foreground hover:text-foreground"
                                >
                                  {KIND_LABEL[e.kind]}
                                  {e.contract ? " · contrato" : ""}
                                </button>
                              </li>
                            );
                          })}
                      </ul>
                    </dd>
                  </div>
                </dl>
                {node.projectId && projectNames[node.projectId] ? (
                  <Link href={`/projects/${node.projectId}`} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary-ink">
                    <span className="link-draw">Ver proyecto: {projectNames[node.projectId]}</span> <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </div>
            ) : (
              <div className="pf-enter">
                {highlightLabel ? (
                  <p className="mb-4 rounded-md border border-primary-ink bg-primary-soft px-3 py-2 text-sm text-foreground">
                    Resaltada la etapa <strong className="font-semibold">{highlightLabel}</strong>: {highlight?.length ?? 0} componentes.
                  </p>
                ) : null}
                <p className="eyebrow">Cómo leer el mapa</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground">
                  Selecciona un nodo para ver qué responsabilidad tiene, qué recibe y qué produce, cómo se prueba y con qué se conecta. Selecciona una conexión para ver su contrato: qué viaja, qué responde y qué ocurre si falla. O elige un recorrido y míralo como arquitectura o como secuencia.
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-2">
                  {counts.map(({ ev, n }) => (
                    <div key={ev} className="flex flex-col-reverse rounded-md border border-border bg-surface p-3">
                      <dt className="mt-1 text-xs leading-snug text-muted-foreground">{evidenceLabels[ev]}</dt>
                      <dd className="font-display text-3xl italic leading-none text-foreground">{n}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {journey ? (
            <div className="border-t border-border p-4">
              <p className="text-sm text-muted-foreground">{journey.summary}</p>
              <div className="mt-3 flex items-center gap-2">
                <button type="button" aria-label="Paso anterior" data-tip="Paso anterior" disabled={step === 0} onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }} className="grid size-10 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2 disabled:opacity-40">
                  ‹
                </button>
                <button
                  type="button"
                  aria-pressed={playing}
                  onClick={() => {
                    if (step >= last) setStep(0);
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground hover:opacity-90"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                    {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9-5.5z" />}
                  </svg>
                  {playing ? "Pausar" : step >= last ? "Repetir" : "Reproducir"}
                </button>
                <button type="button" aria-label="Paso siguiente" data-tip="Paso siguiente" disabled={step >= last} onClick={() => { setPlaying(false); setStep((s) => Math.min(last, s + 1)); }} className="grid size-10 place-items-center rounded-full border border-border text-foreground hover:bg-surface-2 disabled:opacity-40">
                  ›
                </button>
              </div>
              <ol className="mt-3 flex gap-1" aria-label="Progreso del recorrido">
                {journey.steps.map((s, i) => (
                  <li key={s.title} className="flex-1">
                    <button type="button" aria-label={`Paso ${i + 1}: ${s.title}`} data-tip={s.title} aria-current={i === step ? "step" : undefined} onClick={() => { setPlaying(false); setStep(i); }} className="block h-2 w-full rounded-full py-0">
                      <span className={`block h-1.5 rounded-full transition-colors duration-300 ${i <= step ? "bg-primary-ink" : "bg-border-strong"}`} />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </aside>
      </div>
      <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        Mapa conceptual construido con las tecnologías y responsabilidades del CV. No representa la topología de ningún cliente; los escenarios usan datos ficticios. Las piezas con borde discontinuo completan la arquitectura de referencia y no se presentan como experiencia.
      </p>
    </div>
  );
}

/** Inspector de una conexión: el contrato que la gobierna y su respaldo. */
function EdgeInspector({
  edge,
  byId,
  evidenceLabels,
  onNode,
}: {
  edge: MapEdge;
  byId: Map<string, MapNode>;
  evidenceLabels: Record<MapEvidence, string>;
  onNode: (id: string) => void;
}) {
  const from = byId.get(edge.from)!;
  const to = byId.get(edge.to)!;
  const c = edge.contract;
  // El respaldo de una conexión es el de su extremo más débil.
  const basis =
    from.evidence === "reference" || to.evidence === "reference"
      ? `${evidenceLabels.reference}: al menos un extremo no consta en el CV.`
      : from.evidence === "professional" && to.evidence === "professional"
        ? "Ambos extremos constan en el CV como experiencia profesional."
        : `Extremos: ${evidenceLabels[from.evidence].toLowerCase()} y ${evidenceLabels[to.evidence].toLowerCase()}.`;
  return (
    <div key={`${edge.from}>${edge.to}`} className="pf-enter">
      <p className="eyebrow">Conexión {KIND_LABEL[edge.kind]}</p>
      <p className="mt-2 text-lg font-semibold leading-snug text-foreground">
        {from.label} <span aria-hidden="true" className="text-primary-ink">→</span>
        <span className="sr-only"> hacia </span> {to.label}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{basis}</p>
      {c ? (
        <dl className="mt-4 grid gap-3 text-sm">
          <div>
            <dt className="eyebrow">Mecanismo</dt>
            <dd className="mt-1 font-mono text-[0.8125rem] text-foreground">{c.via}</dd>
          </div>
          <div>
            <dt className="eyebrow">{edge.kind === "async" ? "El mensaje lleva" : "Transporta"}</dt>
            <dd className="mt-1">
              <ul className="grid gap-1">
                {c.carries.map((x) => (
                  <li key={x} className="flex gap-2 leading-relaxed text-foreground">
                    <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-primary-ink" />
                    {x}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          {[
            [edge.kind === "async" ? "Confirmación" : "Respuesta", c.reply],
            ["Si falla", c.onFailure],
            ["Garantía", c.guarantee],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="eyebrow">{k}</dt>
              <dd className="mt-1 leading-relaxed text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-foreground">Conexión estructural: no tiene un contrato propio que documentar.</p>
      )}
      {c?.sample ? (
        <figure className="mt-4">
          <figcaption className="eyebrow">{c.sample.label}</figcaption>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-[0.6875rem] leading-relaxed text-foreground">{c.sample.code}</pre>
        </figure>
      ) : null}
      {c ? <p className="mt-3 text-xs text-muted-foreground">Contrato ilustrativo con datos ficticios: describe el patrón, no el sistema de un cliente.</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {[from, to].map((n) => (
          <button key={n.id} type="button" onClick={() => onNode(n.id)} className="inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-foreground hover:bg-surface-2">
            Ver {n.label}
          </button>
        ))}
      </div>
    </div>
  );
}
