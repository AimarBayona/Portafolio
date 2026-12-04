import type { ReactNode } from "react";

export type CaseInfo = {
  problem: string;
  context: string;
  constraints: string[];
  decision: string;
  advantages: string[];
  limitations: string[];
  alternatives: string[];
};

/**
 * Plantilla de caso técnico compartida (misma estructura en los cuatro frameworks):
 * explicación → demostración ejecutable → código representativo.
 */
export function CaseStudy({ title, info, demo, code }: { title: string; info: CaseInfo; demo: ReactNode; code: string }) {
  return (
    <section aria-label={title} className="grid gap-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <dl className="grid content-start gap-4 text-[0.9375rem] leading-relaxed">
          <Item label="Problema">{info.problem}</Item>
          <Item label="Contexto">{info.context}</Item>
          <Item label="Restricciones"><Bullets items={info.constraints} /></Item>
          <Item label="Decisión">{info.decision}</Item>
        </dl>
        <dl className="grid content-start gap-4 text-[0.9375rem] leading-relaxed">
          <Item label="Ventajas"><Bullets items={info.advantages} sign="+" /></Item>
          <Item label="Limitaciones"><Bullets items={info.limitations} sign="−" /></Item>
          <Item label="Alternativas consideradas"><Bullets items={info.alternatives} /></Item>
        </dl>
      </div>
      <div className="rounded-lg border border-border bg-surface p-4 sm:p-6" style={{ borderTop: "2px solid var(--color-brand)" }}>
        <p className="pf-eyebrow mb-4">Demostración ejecutable</p>
        {demo}
      </div>
      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-foreground">Implementación representativa</summary>
        <pre className="pf-code mt-3"><code>{code}</code></pre>
      </details>
    </section>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="pf-eyebrow">{label}</dt>
      <dd className="mt-1 text-foreground">{children}</dd>
    </div>
  );
}

function Bullets({ items, sign }: { items: string[]; sign?: string }) {
  return (
    <ul className="grid gap-1">
      {items.map((i) => (
        <li key={i}>{sign ? `${sign} ` : ""}{i}</li>
      ))}
    </ul>
  );
}
