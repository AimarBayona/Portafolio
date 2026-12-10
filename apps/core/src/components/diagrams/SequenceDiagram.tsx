import type { Journey, JourneyStep, MapEdge, MapEvidence, MapNode, SeqMessage } from "@portfolio/content";

type Props = {
  journey: Journey;
  step: number;
  onStep: (i: number) => void;
  edges: MapEdge[];
  byId: Map<string, MapNode>;
  /** Orden de las líneas de vida (el de las columnas del mapa: izquierda → derecha). */
  order: Map<string, number>;
  evColor: Record<MapEvidence, string>;
  uid: string;
};

const PAD_X = 84;
const LANE = 156;
const HEAD_Y = 14;
const HEAD_H = 46;
const ROW = 38;
const STEP_GAP = 14;
const TOP = HEAD_Y + HEAD_H + 26;

/** Mensajes de un paso: los declarados o, si faltan, los derivados de sus aristas. */
export function stepMessages(s: JourneyStep, edges: MapEdge[]): SeqMessage[] {
  if (s.seq) return s.seq;
  const found = s.edges.map((k) => edges.find((e) => `${e.from}>${e.to}` === k)).filter((e): e is MapEdge => Boolean(e));
  if (found.length === 0) {
    const at = s.nodes[0];
    return at ? [{ from: at, to: at, label: s.title, kind: "note" }] : [];
  }
  return found.map((e) => ({ from: e.from, to: e.to, label: e.label ?? s.title, kind: e.kind === "async" ? "async" : "call" }));
}

type Row = { i: number; title: string; msgs: SeqMessage[] };

/** Posición vertical de cada mensaje y franja de cada paso (función pura, fuera del render). */
function placeRows(rows: Row[]) {
  let y = TOP;
  const placed = rows.map((r) => {
    const y0 = y;
    const items = r.msgs.map((m) => {
      const my = y + ROW / 2 + 6;
      y += ROW;
      return { m, y: my };
    });
    y += STEP_GAP;
    return { ...r, y0, y1: y - STEP_GAP, items };
  });
  return { placed, height: y + 10 };
}

/**
 * Vista temporal del recorrido: qué ocurre y en qué orden (el mapa responde quién habla
 * con quién). SVG puro; el paso actual se resalta y cada paso es clicable.
 */
export function SequenceDiagram({ journey, step, onStep, edges, byId, order, evColor, uid }: Props) {
  const rows = journey.steps.map((s, i) => ({ i, title: s.title, msgs: stepMessages(s, edges) }));
  const lifelines = [...new Set(rows.flatMap((r) => r.msgs.flatMap((m) => [m.from, m.to])))].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  const x = (id: string) => PAD_X + lifelines.indexOf(id) * LANE;
  const width = PAD_X * 2 + Math.max(1, lifelines.length - 1) * LANE;

  const { placed, height } = placeRows(rows);

  return (
    <div className="surface-technical overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={`Diagrama de secuencia: ${journey.label}. ${journey.steps.length} pasos; el paso actual está resaltado.`}
        className="block h-auto w-full"
        style={{ minWidth: `${Math.max(640, lifelines.length * 132)}px` }}
      >
        <defs>
          {(["base", "active"] as const).map((v) => (
            <g key={v}>
              <marker id={`${uid}-seq-solid-${v}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={v === "active" ? "var(--color-primary-ink)" : "var(--color-text-muted)"} />
              </marker>
              <marker id={`${uid}-seq-open-${v}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10" fill="none" strokeWidth="1.6" stroke={v === "active" ? "var(--color-primary-ink)" : "var(--color-text-muted)"} />
              </marker>
            </g>
          ))}
        </defs>

        {/* Franja del paso actual (se desplaza con transform: sin relayout). */}
        {placed[step] ? (
          <rect
            x={6}
            y={0}
            width={width - 12}
            height={placed[step]!.y1 - placed[step]!.y0 + 8}
            rx={10}
            fill="var(--color-primary-soft)"
            opacity={0.7}
            style={{ transform: `translateY(${placed[step]!.y0 - 4}px)`, transition: "transform 400ms var(--motion-ease-out), height 400ms var(--motion-ease-out)" }}
          />
        ) : null}

        {/* Líneas de vida */}
        {lifelines.map((id) => {
          const n = byId.get(id);
          if (!n) return null;
          const cx = x(id);
          const ref = n.evidence === "reference";
          return (
            <g key={id}>
              <line x1={cx} x2={cx} y1={HEAD_Y + HEAD_H} y2={height - 6} stroke="var(--color-border-strong)" strokeDasharray="3 5" />
              <rect x={cx - 68} y={HEAD_Y} width={136} height={HEAD_H} rx={9} fill={ref ? "var(--color-background)" : "var(--color-surface)"} stroke="var(--color-border-strong)" strokeDasharray={ref ? "4 3" : undefined} />
              <circle cx={cx - 54} cy={HEAD_Y + 15} r={3.5} fill={evColor[n.evidence]} />
              <text x={cx} y={HEAD_Y + 20} textAnchor="middle" className="fill-[var(--color-text)] text-[11.5px] font-semibold">
                {n.label.length > 20 ? `${n.label.slice(0, 19)}…` : n.label}
              </text>
              <text x={cx} y={HEAD_Y + 36} textAnchor="middle" className="fill-[var(--color-text-muted)] font-mono text-[9.5px]">
                {(n.tech[0] ?? "").slice(0, 22)}
              </text>
            </g>
          );
        })}

        {/* Mensajes, agrupados por paso */}
        {placed.map((r) => {
          const state = r.i === step ? "now" : r.i < step ? "past" : "next";
          const ink = state === "now" ? "var(--color-primary-ink)" : "var(--color-text-muted)";
          const v = state === "now" ? "active" : "base";
          return (
            <g key={r.i} onClick={() => onStep(r.i)} className="cursor-pointer transition-opacity duration-300" opacity={state === "next" ? 0.35 : 1}>
              <rect x={0} y={r.y0} width={width} height={r.y1 - r.y0} fill="transparent" />
              <text x={14} y={r.y0 + ROW / 2 + 10} className="font-mono text-[11px]" fill={ink}>
                {String(r.i + 1).padStart(2, "0")}
              </text>
              {r.items.map(({ m, y: my }, j) => {
                if (m.kind === "note") {
                  const cx = x(m.from);
                  return (
                    <g key={j}>
                      <rect x={cx + 8} y={my - 16} width={Math.min(220, m.label.length * 6.4 + 20)} height={24} rx={5} fill="var(--color-surface-2)" stroke={state === "now" ? "var(--color-primary-ink)" : "var(--color-border)"} />
                      <text x={cx + 18} y={my} className="text-[11px]" fill="var(--color-text)">
                        {m.label}
                      </text>
                    </g>
                  );
                }
                const x1 = x(m.from);
                const x2 = x(m.to);
                const dir = x2 > x1 ? 1 : -1;
                return (
                  <g key={j}>
                    <line
                      x1={x1}
                      x2={x2 - dir * 2}
                      y1={my}
                      y2={my}
                      stroke={ink}
                      strokeWidth={state === "now" ? 2 : 1.3}
                      strokeDasharray={m.kind === "return" ? "3 4" : m.kind === "async" ? "7 5" : undefined}
                      markerEnd={`url(#${uid}-seq-${m.kind === "call" ? "solid" : "open"}-${v})`}
                      className={state === "now" && m.kind !== "return" ? "map-edge-live" : undefined}
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y={my - 7}
                      textAnchor="middle"
                      className={`text-[11px] ${state === "now" ? "font-semibold" : ""}`}
                      fill={state === "now" ? "var(--color-text)" : "var(--color-text-muted)"}
                      paintOrder="stroke"
                      stroke="var(--color-background)"
                      strokeWidth={4}
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Equivalente textual para lectores de pantalla. */}
      <ol className="sr-only">
        {rows.map((r) => (
          <li key={r.i} aria-current={r.i === step ? "step" : undefined}>
            Paso {r.i + 1}, {r.title}:{" "}
            {r.msgs.map((m) => (m.kind === "note" ? `${byId.get(m.from)?.label}: ${m.label}` : `${byId.get(m.from)?.label} a ${byId.get(m.to)?.label}, ${m.label}`)).join("; ")}
          </li>
        ))}
      </ol>
    </div>
  );
}
