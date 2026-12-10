import type { Metadata } from "next";
import Link from "next/link";
import { EVIDENCE_LABEL, frontendPractices, labEntries } from "@portfolio/content";
import { FRAME_META } from "@portfolio/contracts";
import { FrontendLayers } from "@/components/diagrams/DomainDiagrams";
import { Arrow, ButtonLink, EvidenceBadge, Reveal } from "@/components/ui";
import { Chapter, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Frontend Engineering",
  description: "Component engineering, design systems, microfrontends, estado, formularios dinámicos, rendimiento y accesibilidad: qué problema resuelve cada práctica y dónde está la evidencia.",
  alternates: { canonical: "/engineering/frontend" },
};

export default function FrontendPage() {
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { label: "Frontend" }]}
        eyebrow="01 · Frontend Engineering"
        title={
          <>
            El frontend como sistema, <em className="font-display font-normal italic text-primary-ink">no como pantallas.</em>
          </>
        }
        intro={
          <p>
            Fortaleza principal documentada: React, Next.js y TypeScript en aplicaciones corporativas. Aquí cada práctica se presenta por el problema que
            resuelve, cómo se aplica y dónde comprobarlo.
          </p>
        }
      />

      <div className="mt-14 grid gap-16">
        <Chapter id="capas" index="01" title="Arquitectura por capas">
          <p className="mb-6 max-w-2xl leading-relaxed text-foreground">
            La misma regla que en una librería corporativa: cada capa depende sólo de las inferiores. Así un cambio de paleta es un cambio de tokens, y un
            microfrontend nuevo sólo necesita implementar el contrato.
          </p>
          <FrontendLayers />
        </Chapter>

        <Chapter id="practicas" index="02" title="Prácticas, problema y evidencia">
          <ol className="grid gap-3">
            {frontendPractices.map((p, i) => (
              <Reveal as="li" key={p.id} id={p.id} className="scroll-mt-24 overflow-hidden rounded-lg border border-border bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                  <h3 className="flex items-baseline gap-3 text-lg font-semibold text-foreground">
                    <span className="font-mono text-xs font-normal text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                    {p.name}
                  </h3>
                  <EvidenceBadge level={p.evidence} />
                </div>
                <div className="grid gap-5 p-5 md:grid-cols-2">
                  <div>
                    <p className="eyebrow">Problema</p>
                    <p className="mt-1.5 text-foreground">{p.problem}</p>
                  </div>
                  <div>
                    <p className="eyebrow">Cómo se aborda</p>
                    <p className="mt-1.5 text-foreground">{p.approach}</p>
                  </div>
                </div>
                <div className="grid gap-4 border-t border-border bg-background/60 p-5 md:grid-cols-2">
                  <div>
                    <p className="eyebrow">Experiencia profesional</p>
                    <p className="mt-1.5 text-sm text-muted-foreground">{p.professional ?? "Sin uso profesional documentado: se demuestra en este portafolio."}</p>
                  </div>
                  <div>
                    <p className="eyebrow">Compruébalo</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {p.demos.map((d) => (
                        <li key={d.label}>
                          <Link href={d.href} className="group/demo inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm text-foreground transition-colors hover:border-border-strong">
                            {d.label}
                            <Arrow className="size-3.5 text-muted-foreground group-hover/demo:translate-x-0.5" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </Chapter>

        <Chapter id="frameworks" index="03" title="Cinco frameworks, un criterio">
          <p className="mb-6 max-w-2xl leading-relaxed text-foreground">
            Conocer un framework no es lo mismo que saber cuándo usarlo. Cada laboratorio aborda el problema para el que ese modelo de reactividad encaja mejor.
          </p>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">Frameworks, foco de cada laboratorio y relación con la trayectoria</caption>
              <thead className="hidden bg-surface-2 md:table-header-group">
                <tr>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Framework</th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Encaja cuando…</th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Trayectoria</th>
                </tr>
              </thead>
              <tbody>
                <tr className="block border-b border-border bg-surface md:table-row">
                  <th scope="row" className="block px-4 pt-4 font-semibold text-foreground md:table-cell md:py-4">
                    <span className="flex items-center gap-2"><span aria-hidden="true" className="size-2 rounded-full" style={{ background: "var(--brand-nextjs)" }} />Next.js 16</span>
                  </th>
                  <td className="block px-4 pt-1 text-foreground md:table-cell md:py-4">{FRAME_META.nextjs.tagline}: rutas, SEO, prerender y orquestación del resto.</td>
                  <td className="block px-4 pb-4 pt-2 md:table-cell md:py-4"><span className="text-muted-foreground">{EVIDENCE_LABEL.professional}</span></td>
                </tr>
                {labEntries.map((lab) => {
                  const meta = FRAME_META[lab.frameId];
                  return (
                    <tr key={lab.frameId} className="block border-b border-border bg-surface last:border-b-0 md:table-row">
                      <th scope="row" className="block px-4 pt-4 font-semibold text-foreground md:table-cell md:py-4">
                        <Link href={`/lab/${lab.frameId}`} className="flex items-center gap-2 hover:underline">
                          <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${lab.frameId})` }} />
                          {meta.label} {meta.version}
                        </Link>
                      </th>
                      <td className="block px-4 pt-1 text-foreground md:table-cell md:py-4">
                        {lab.focus} <span className="text-muted-foreground">— {lab.demonstrates.slice(0, 3).join(", ")}.</span>
                      </td>
                      <td className="block px-4 pb-4 pt-2 md:table-cell md:py-4">
                        <span className="text-muted-foreground">{lab.careerRelation.evidence === "not-documented" ? "Sólo demostración" : EVIDENCE_LABEL[lab.careerRelation.evidence]}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Chapter>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/lab">
            Abrir el laboratorio <Arrow />
          </ButtonLink>
          <ButtonLink href="/responsive" variant="outline">
            Responsive Lab
          </ButtonLink>
          <ButtonLink href="/engineering/backend" variant="ghost">
            Siguiente: Backend →
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
