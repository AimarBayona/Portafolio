import type { TradeOff } from "@portfolio/content";
import { Reveal } from "@/components/ui";

/** Decisiones explicadas como trade-offs: a favor, en contra y el criterio que las resuelve. */
export function TradeOffs({ items }: { items: TradeOff[] }) {
  return (
    <ol className="grid gap-4">
      {items.map((t, i) => (
        <Reveal as="li" key={t.question} className="overflow-hidden rounded-lg border border-border bg-surface">
          <h3 className="flex items-baseline gap-3 border-b border-border px-5 py-4 text-lg font-semibold text-foreground">
            <span className="font-mono text-xs font-normal text-subtle-foreground">T{i + 1}</span>
            {t.question}
          </h3>
          <div className="grid md:grid-cols-2">
            <div className="p-5">
              <p className="eyebrow text-success">A favor</p>
              <ul className="mt-2 grid gap-1.5 text-sm text-foreground">
                {t.favors.map((f) => (
                  <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-success">+</span>{f}</li>
                ))}
              </ul>
            </div>
            <div className="border-t border-border p-5 md:border-l md:border-t-0">
              <p className="eyebrow text-danger">En contra</p>
              <ul className="mt-2 grid gap-1.5 text-sm text-foreground">
                {t.against.map((f) => (
                  <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-danger">−</span>{f}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="border-t border-border bg-primary-soft px-5 py-3 text-sm text-foreground">
            <span className="font-semibold">Criterio:</span> {t.criterion}
          </p>
        </Reveal>
      ))}
    </ol>
  );
}

/** Aviso de alcance: separa la experiencia documentada de los ejemplos explicativos. */
export function ScopeNote({ documented, children }: { documented: string; children?: React.ReactNode }) {
  return (
    <aside className="grid gap-3 rounded-lg border border-border bg-surface p-5 text-sm sm:grid-cols-[auto_1fr] sm:gap-5">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-primary-soft font-mono text-xs text-primary-ink">ⓘ</span>
      <div className="grid gap-2 leading-relaxed">
        <p className="text-foreground">
          <span className="font-semibold">Experiencia documentada:</span> {documented}
        </p>
        <p className="text-muted-foreground">
          {children ?? "Los fragmentos de código de esta página son ejemplos ilustrativos escritos para explicar cada técnica. No son código de clientes ni reproducen sistemas reales."}
        </p>
      </div>
    </aside>
  );
}
