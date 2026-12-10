import type { Metadata } from "next";
import Link from "next/link";
import { JOURNEYS, MAP_DOMAINS, MAP_EDGES, MAP_EVIDENCE_LABEL, MAP_NODES, dataTechnologies, frontendPractices, projects, requestFlows } from "@portfolio/content";
import { FullStackExplorer } from "@/components/diagrams/FullStackExplorer";
import { Capabilities } from "@/components/home/Capabilities";
import { Scramble } from "@/components/ui/scramble-text";
import { TechLandscape } from "@/components/home/TechLandscape";
import { Arrow, Reveal } from "@/components/ui";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Ingeniería",
  description: "Frontend, backend y datos: cómo se relacionan las capas de una solución corporativa, con evidencia documentada y ejemplos técnicos.",
  alternates: { canonical: "/engineering" },
};

export default function EngineeringPage() {
  const corp = requestFlows[0]!;
  const domains = [
    {
      href: "/engineering/frontend",
      index: "01",
      name: "Ingeniería Frontend",
      claim: "El frontend como sistema: tokens, componentes, contratos y aplicaciones.",
      stat: `${frontendPractices.filter((p) => p.evidence === "professional").length} de ${frontendPractices.length} prácticas con respaldo profesional`,
      visual: (
        <div aria-hidden="true" className="grid gap-1">
          {["Host", "Apps", "Features", "Componentes", "Contratos", "Tokens"].map((l, i) => (
            <span key={l} className="block h-3.5 rounded-xs bg-surface-2 transition-transform duration-300 ease-emphasized group-hover/d:translate-x-1" style={{ width: `${100 - i * 9}%`, transitionDelay: `${i * 30}ms` }} />
          ))}
        </div>
      ),
    },
    {
      href: "/engineering/backend",
      index: "02",
      name: "Ingeniería Backend",
      claim: "El recorrido de una petición: servicios, lógica de negocio, integración y persistencia.",
      stat: `${corp.steps.length} capas en el recorrido corporativo documentado`,
      visual: (
        <div aria-hidden="true" className="flex items-center gap-1.5">
          {corp.steps.map((s, i) => (
            <span key={s.id} className="flex flex-1 items-center gap-1.5">
              <span className="size-3.5 shrink-0 rounded-full border border-border-strong bg-surface transition-colors duration-300 group-hover/d:border-primary-ink group-hover/d:bg-primary" style={{ transitionDelay: `${i * 80}ms` }} />
              {i < corp.steps.length - 1 ? <span className="h-px flex-1 bg-border-strong" /> : null}
            </span>
          ))}
        </div>
      ),
    },
    {
      href: "/engineering/data",
      index: "03",
      name: "Ingeniería de datos",
      claim: "PL/SQL, SQL y modelos documentales: lógica cerca de los datos y criterio para elegir.",
      stat: `${dataTechnologies.filter((t) => t.evidence === "professional").length} tecnologías de datos con uso profesional`,
      visual: (
        <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="h-5 rounded-xs border border-border bg-surface-2 transition-colors duration-300 group-hover/d:border-border-strong" style={{ transitionDelay: `${i * 40}ms` }} />
          ))}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="container-pf py-10 sm:py-14">
        <PageHeader
          crumbs={[{ href: "/", label: "Inicio" }, { label: "Ingeniería" }]}
          eyebrow="Dominios de ingeniería"
          title={
            <>
              De la interfaz <em className="font-display font-normal italic text-primary-ink">a los datos.</em>
            </>
          }
          intro={<p>El frontend es la especialidad; el contexto es el sistema completo. Tres dominios, explicados por cómo se relacionan y no como listas de tecnologías.</p>}
          aside={
            <Link href="#arquitectura-full-stack" className="group/btn inline-flex items-center gap-2 text-sm font-medium text-foreground">
              <span className="link-draw">Explorar el mapa Full Stack</span>
              <Arrow />
            </Link>
          }
        />

        <ul className="mt-12 grid gap-3 lg:grid-cols-3">
          {domains.map((d, i) => (
            <Reveal as="li" key={d.href} delay={i * 60}>
              <Link href={d.href} className="group/d flex h-full flex-col gap-6 rounded-lg border border-border bg-surface p-6 transition-[border-color,box-shadow,transform] duration-200 ease-emphasized hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md">
                <span className="flex items-center justify-between">
                  <span className="font-mono text-xs text-subtle-foreground">{d.index}</span>
                  <Arrow className="text-muted-foreground transition-transform duration-200 group-hover/d:translate-x-1" />
                </span>
                {d.visual}
                <span>
                  <span className="block text-2xl font-semibold tracking-tight text-foreground">{d.name}</span>
                  <span className="mt-2 block leading-relaxed text-muted-foreground">{d.claim}</span>
                </span>
                <span className="mt-auto border-t border-border pt-4 font-mono text-[0.6875rem] text-muted-foreground">{d.stat}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>

      <section id="arquitectura-full-stack" aria-labelledby="fullstack-title" className="surface-ambient ambient-drift scroll-mt-20 overflow-hidden border-t border-border py-[var(--space-section)]">
        <div className="container-pf">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="eyebrow flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-border-strong" />
                Arquitectura Full Stack empresarial
              </p>
              <h2 id="fullstack-title" className="mt-4 text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]">
                <Scramble trigger="view" duration={900}>
                  De la identidad a los datos. <em className="font-display font-normal italic text-primary-ink">Del commit a producción.</em>
                </Scramble>
              </h2>
            </div>
            <p className="max-w-xl leading-relaxed text-muted-foreground lg:col-span-5">
              Qué responsabilidad cumple cada pieza, qué recibe, qué produce y con qué se conecta. Cada nodo declara su respaldo: lo que no consta en el CV aparece como arquitectura de referencia, nunca como experiencia.
            </p>
          </div>
          <div className="mt-10">
            <FullStackExplorer
              domains={MAP_DOMAINS}
              nodes={MAP_NODES}
              edges={MAP_EDGES}
              journeys={JOURNEYS}
              evidenceLabels={MAP_EVIDENCE_LABEL}
              projectNames={Object.fromEntries(projects.map((p) => [p.id, p.name]))}
            />
          </div>
        </div>
      </section>

      <Capabilities />
      <TechLandscape />
    </>
  );
}
