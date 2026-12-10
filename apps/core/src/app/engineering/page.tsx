import type { Metadata } from "next";
import Link from "next/link";
import { dataTechnologies, frontendPractices, requestFlows } from "@portfolio/content";
import { Capabilities } from "@/components/home/Capabilities";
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
      <Capabilities />
      <TechLandscape />
    </>
  );
}
