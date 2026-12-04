import { EVIDENCE_LABEL, EVIDENCE_SHORT, type EvidenceLevel } from "@portfolio/content";

const dot: Record<EvidenceLevel, string> = {
  professional: "bg-ev-professional",
  complementary: "bg-ev-complementary",
  skill: "bg-ev-skill",
  demo: "bg-ev-demo",
};

const ring: Record<EvidenceLevel, string> = {
  professional: "border-ev-professional/40 text-foreground",
  complementary: "border-ev-complementary/40 text-foreground",
  skill: "border-border-strong text-muted-foreground",
  demo: "border-ev-demo/45 text-foreground",
};

/** Insignia del nivel de evidencia. El texto completo queda disponible para lectores de pantalla. */
export function EvidenceBadge({ level, short = true, className = "" }: { level: EvidenceLevel; short?: boolean; className?: string }) {
  return (
    <span
      title={EVIDENCE_LABEL[level]}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[0.6875rem] tracking-wide ${ring[level]} ${className}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot[level]}`} />
      {short ? (
        <>
          <span aria-hidden="true">{EVIDENCE_SHORT[level]}</span>
          <span className="sr-only">{EVIDENCE_LABEL[level]}</span>
        </>
      ) : (
        EVIDENCE_LABEL[level]
      )}
    </span>
  );
}

export function EvidenceLegend({ className = "" }: { className?: string }) {
  const levels: EvidenceLevel[] = ["professional", "complementary", "skill", "demo"];
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="eyebrow mr-1">Leyenda de evidencia</span>
      {levels.map((l) => (
        <EvidenceBadge key={l} level={l} short={false} />
      ))}
    </div>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-sm border border-border bg-surface-2 px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">{children}</span>;
}
