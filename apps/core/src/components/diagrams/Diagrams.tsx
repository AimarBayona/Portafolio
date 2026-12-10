import type { ReactNode } from "react";

/**
 * Diagramas SVG escalables (viewBox) con colores de tokens vía currentColor/clases.
 * Las líneas de flujo usan `.diagram-flow` (stroke-dashoffset), que se detiene con reduced-motion.
 */

type BoxProps = { x: number; y: number; w: number; h: number; title: string; sub?: string; tone?: "primary" | "neutral" | "muted" };

export function Box({ x, y, w, h, title, sub, tone = "neutral" }: BoxProps) {
  const fill = tone === "primary" ? "var(--color-primary-soft)" : tone === "muted" ? "var(--color-surface-2)" : "var(--color-surface)";
  const stroke = tone === "primary" ? "var(--color-primary-ink)" : "var(--color-border-strong)";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={stroke} strokeWidth={1.2} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 4)} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--color-text)">
        {title}
      </text>
      {sub ? (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize={10.5} fill="var(--color-text-muted)" fontFamily="var(--font-mono)">
          {sub}
        </text>
      ) : null}
    </g>
  );
}

export function Flow({ d, label, lx, ly, m }: { d: string; label?: string; lx?: number; ly?: number; m: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke="var(--color-border-strong)" strokeWidth={1.2} />
      <path d={d} fill="none" stroke="var(--color-primary-ink)" strokeWidth={1.4} className="diagram-flow" markerEnd={`url(#${m})`} />
      {label && lx !== undefined && ly !== undefined ? (
        <text x={lx} y={ly} fontSize={10} fill="var(--color-text-muted)" fontFamily="var(--font-mono)" textAnchor="middle">
          {label}
        </text>
      ) : null}
    </g>
  );
}

export function Frame({ title, desc, viewBox, children, caption }: { title: string; desc: string; viewBox: string; children: (marker: string) => ReactNode; caption: string }) {
  const id = title.normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
  const marker = `${id}-arrow`;
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-background">
      {/* En pantallas estrechas el SVG conserva un ancho legible y se desplaza dentro de la figura (nunca la página). */}
      <div className="overflow-x-auto overscroll-x-contain" tabIndex={0} role="group" aria-label={`${title} (desplazable)`}>
      <svg viewBox={viewBox} role="img" aria-labelledby={`${id}-t ${id}-d`} className="h-auto w-full min-w-[34rem]" style={{ fontFamily: "var(--font-sans)" }}>
        <title id={`${id}-t`}>{title}</title>
        <desc id={`${id}-d`}>{desc}</desc>
        <defs>
          <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill="var(--color-primary-ink)" />
          </marker>
        </defs>
        {children(marker)}
      </svg>
      </div>
      <figcaption className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

export function IntegrationDiagram() {
  return (
    <Frame
      title="Diagrama conceptual de integración"
      desc="Frontends React y Next.js consumen APIs REST de servicios Spring Boot, que persisten en Oracle y MongoDB. Un Service Bus sincroniza la información entre múltiples cores."
      viewBox="0 0 640 260"
      caption="Conceptual: resume las piezas descritas en el CV, no la topología real del cliente."
    >
      {(m) => (
        <>
      <Box x={20} y={30} w={150} h={56} title="Frontend" sub="React · Next.js" tone="primary" />
      <Box x={20} y={150} w={150} h={56} title="Form.io · Prismic" sub="plataformas" tone="muted" />
      <Box x={245} y={90} w={150} h={64} title="Servicios" sub="Spring Boot · REST" />
      <Box x={470} y={20} w={150} h={50} title="Oracle" sub="SQL · PL/SQL" tone="muted" />
      <Box x={470} y={95} w={150} h={50} title="MongoDB" tone="muted" />
      <Box x={470} y={180} w={150} h={56} title="Cores" sub="sistemas corporativos" tone="muted" />
      <Box x={245} y={196} w={150} h={40} title="Service Bus" />
      <Flow m={m} d="M170 58 C 210 58, 210 110, 245 112" label="REST" lx={207} ly={74} />
      <Flow m={m} d="M170 178 C 210 178, 210 140, 245 136" />
      <Flow m={m} d="M395 112 C 430 112, 430 45, 470 45" />
      <Flow m={m} d="M395 124 L 470 120" />
      <Flow m={m} d="M320 154 L 320 196" />
      <Flow m={m} d="M395 216 L 470 208" label="sync" lx={432} ly={202} />
        </>
      )}
    </Frame>
  );
}

export function SdkDiagram() {
  return (
    <Frame
      title="Diagrama de librerías compartidas"
      desc="Un conjunto de SDKs y librerías internas con componentes, funcionalidades y procesos es consumido por varias aplicaciones."
      viewBox="0 0 640 220"
      caption="Conceptual: SDKs y librerías internas consumidos por múltiples aplicaciones (CV)."
    >
      {(m) => (
        <>
      <Box x={225} y={20} w={190} h={64} title="SDKs y librerías internas" sub="componentes · procesos" tone="primary" />
      {[0, 1, 2].map((i) => (
        <Box key={i} x={30 + i * 210} y={150} w={160} h={50} title={`Aplicación ${String.fromCharCode(65 + i)}`} sub="React · Next.js" />
      ))}
      <Flow m={m} d="M290 84 C 290 120, 110 115, 110 150" />
      <Flow m={m} d="M320 84 L 320 150" />
      <Flow m={m} d="M350 84 C 350 120, 530 115, 530 150" />
      <text x={320} y={125} textAnchor="middle" fontSize={10} fill="var(--color-text-muted)" fontFamily="var(--font-mono)">
        consistencia técnica y visual
      </text>
        </>
      )}
    </Frame>
  );
}

export function EcosystemDiagram() {
  const frames = [
    { id: "React", c: "var(--brand-react)" },
    { id: "Angular", c: "var(--brand-angular)" },
    { id: "Vue", c: "var(--brand-vue)" },
    { id: "Svelte", c: "var(--brand-svelte)" },
  ];
  return (
    <Frame
      title="Contenedores del ecosistema (C4 nivel 2)"
      desc="El host Next.js orquesta cuatro microfrontends en iframes mediante postMessage. Comparten tres paquetes: contratos, tokens y contenido."
      viewBox="0 0 640 300"
      caption="C4 · contenedores: host, microfrontends aislados y paquetes compartidos del monorepo."
    >
      {(m) => (
        <>
      <Box x={220} y={16} w={200} h={60} title="Host · Next.js 16" sub="orquestación · SEO · tema" tone="primary" />
      {frames.map((f, i) => (
        <g key={f.id}>
          <rect x={16 + i * 158} y={130} width={140} height={56} rx={8} fill="var(--color-surface)" stroke={f.c} strokeWidth={1.6} />
          <text x={86 + i * 158} y={155} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--color-text)">
            {f.id}
          </text>
          <text x={86 + i * 158} y={172} textAnchor="middle" fontSize={10.5} fill="var(--color-text-muted)" fontFamily="var(--font-mono)">
            iframe aislado
          </text>
          <Flow m={m} d={`M${300 + i * 13} 76 C ${300 + i * 13} 104, ${86 + i * 158} 100, ${86 + i * 158} 130`} />
        </g>
      ))}
      <text x={320} y={112} textAnchor="middle" fontSize={10} fill="var(--color-text-muted)" fontFamily="var(--font-mono)">
        postMessage v2 · origin + source + esquema
      </text>
      {["@portfolio/contracts", "@portfolio/design-tokens", "@portfolio/content"].map((p, i) => (
        <Box key={p} x={36 + i * 196} y={236} w={176} h={44} title={p} tone="muted" />
      ))}
      <path d="M20 218 H 620" stroke="var(--color-border)" strokeDasharray="4 4" />
      <text x={20} y={212} fontSize={10} fill="var(--color-text-muted)" fontFamily="var(--font-mono)">
        paquetes compartidos en build
      </text>
        </>
      )}
    </Frame>
  );
}

export function SequenceDiagram() {
  const steps = [
    { from: 1, to: 0, label: "FRAME_READY { sections } — reintento cada 400 ms" },
    { from: 0, to: 1, label: "HOST_READY { theme, palette }" },
    { from: 1, to: 0, label: "RESIZE { height } — ResizeObserver + rAF" },
    { from: 0, to: 1, label: "NAVIGATE { section }" },
    { from: 1, to: 0, label: "ROUTE { section }" },
    { from: 0, to: 1, label: "THEME { theme, palette } — al cambiar preferencia" },
    { from: 1, to: 0, label: "INTERACTION · FRAME_ERROR" },
  ];
  const x = [140, 500];
  return (
    <Frame
      title="Secuencia del protocolo host-frame"
      desc="Handshake FRAME_READY y HOST_READY, seguido de mensajes de tamaño, navegación, ruta, tema, interacción y error."
      viewBox={`0 0 640 ${80 + steps.length * 40}`}
      caption="Cada mensaje se valida por origin, source (ventana exacta) y esquema antes de procesarse."
    >
      {(m) => (
        <>
      <Box x={60} y={12} w={160} h={40} title="Host (Next.js)" tone="primary" />
      <Box x={420} y={12} w={160} h={40} title="Microfrontend" />
      {x.map((cx) => (
        <line key={cx} x1={cx} x2={cx} y1={52} y2={60 + steps.length * 40} stroke="var(--color-border-strong)" strokeDasharray="3 4" />
      ))}
      {steps.map((s, i) => {
        const y = 80 + i * 40;
        const x1 = x[s.from]!;
        const x2 = x[s.to]!;
        return (
          <g key={s.label}>
            <line x1={x1} x2={x2 + (x2 > x1 ? -4 : 4)} y1={y} y2={y} stroke="var(--color-primary-ink)" strokeWidth={1.3} markerEnd={`url(#${m})`} />
            <text x={320} y={y - 7} textAnchor="middle" fontSize={10.5} fill="var(--color-text)" fontFamily="var(--font-mono)">
              {s.label}
            </text>
          </g>
        );
      })}
        </>
      )}
    </Frame>
  );
}
