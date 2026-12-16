import Link from "next/link";
import { labEntries } from "@portfolio/content";
import { FRAME_META } from "@portfolio/contracts";
import { Reveal, Section } from "@/components/ui";
import { labRelation } from "@/lib/lab-relation";

const BRAND: Record<string, string> = {
  react: "var(--brand-react)",
  angular: "var(--brand-angular)",
  vue: "var(--brand-vue)",
  svelte: "var(--brand-svelte)",
};

/** Fichas estáticas: la portada no carga ningún microfrontend (ADR-002). */
export function LabPreview({ standalone = false }: { standalone?: boolean }) {
  const grid = (
    <ul className="grid gap-3 sm:grid-cols-2">
      {labEntries.map((lab, i) => {
        const meta = FRAME_META[lab.frameId];
        const relation = labRelation(lab);
        return (
          <Reveal as="li" key={lab.frameId} delay={(i % 2) * 60}>
            <Link
              href={`/lab/${lab.frameId}`}
              className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface p-5 transition-[border-color,transform,box-shadow] duration-200 ease-emphasized hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md sm:p-6"
              style={{ ["--lab-brand" as string]: BRAND[lab.frameId] }}
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-25 bg-[var(--lab-brand)] transition-transform duration-300 ease-emphasized group-hover:scale-x-100" />
              <span className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-muted-foreground">
                  {meta.label} {meta.version}
                </span>
                <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">{relation.badge}</span>
              </span>
              <span className="mt-3 text-xl font-semibold text-foreground">{lab.title}</span>
              <span className="mt-1 text-sm text-muted-foreground">{lab.focus}</span>
              <span className="mt-2 text-xs text-subtle-foreground">{relation.tech}</span>
              <span className="mt-4 flex flex-wrap gap-1.5">
                {lab.demonstrates.slice(0, 4).map((d) => (
                  <span key={d} className="rounded-sm bg-surface-2 px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
                    {d}
                  </span>
                ))}
              </span>
              <span className="mt-auto pt-5 text-sm font-medium text-foreground">
                Abrir laboratorio <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </Reveal>
        );
      })}
    </ul>
  );

  if (standalone) return grid;
  return (
    <Section
      id="laboratorio"
      index="06"
      eyebrow="Demostraciones técnicas"
      title="Cuatro microfrontends, una experiencia."
      intro={
        <p>
          Demostraciones ejecutables en React, Angular, Vue y Svelte, integradas en este host mediante un protocolo tipado. Son proyectos demostrativos, no
          trabajos comerciales.
        </p>
      }
    >
      {grid}
    </Section>
  );
}
