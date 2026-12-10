import type { Metadata } from "next";
import { adrs } from "@portfolio/content";
import { EcosystemDiagram, SequenceDiagram } from "@/components/diagrams/Diagrams";
import { ArchitectureSection } from "@/components/home/ArchitectureLeadership";
import { Reveal } from "@/components/ui";
import { Scramble } from "@/components/ui/scramble-text";

export const metadata: Metadata = {
  title: "Arquitectura y decisiones",
  description: "Diagramas C4 y de secuencia, ADRs y estrategias de rendimiento, seguridad y testing del ecosistema de microfrontends.",
  alternates: { canonical: "/architecture" },
};

const STRATEGIES: { title: string; scope?: string; points: string[] }[] = [
  {
    title: "Rendimiento",
    points: [
      "Portada sin iframes: los microfrontends se cargan por ruta (ADR-002).",
      "Presupuestos: JS inicial por microfrontend ≤ 250 kB sin comprimir; Angular con budgets de build (500 kB aviso / 1 MB error).",
      "Animaciones sólo con transform y opacity; IntersectionObserver en vez de listeners de scroll.",
      "RESIZE agrupado por requestAnimationFrame y emitido sólo cuando cambia la altura.",
    ],
  },
  {
    title: "Seguridad del canal entre aplicaciones",
    scope:
      "Alcance: protege la comunicación host ↔ microfrontends. No es autenticación empresarial: este sitio no tiene login. SSO, sesiones y autorización se tratan aparte en el mapa Full Stack (recorrido «Sesión y acceso»), como arquitectura de referencia salvo los módulos de usuarios y permisos, que sí constan en el CV.",
    points: [
      "Validación de origin, source y esquema en ambos extremos del canal.",
      "CSP con frame-src limitado a los orígenes de los microfrontends y frame-ancestors en cada frame.",
      "iframes con sandbox mínimo (scripts, same-origin propio y formularios).",
      "JSON-LD serializado con escape de `<`; sin HTML de terceros renderizado.",
    ],
  },
  {
    title: "Testing de este portafolio",
    scope: "Pruebas que se ejecutan sobre este repositorio. Las herramientas de testing del CV (Swagger, Postman, pruebas unitarias) se clasifican aparte, con su nivel de respaldo, en Ingeniería.",
    points: [
      "Contract testing del protocolo (Vitest + jsdom): esquemas, origin/source, handshake, limpieza de listeners.",
      "Integridad del contenido: ninguna afirmación profesional sin fuente documental.",
      "Unit/component testing en Angular con el runner de Vitest.",
      "E2E (Playwright), accesibilidad (axe-core, WCAG 2.2 AA) y barrido de overflow de 320 a 1920 px contra el ecosistema en ejecución.",
      "Contraste AA de las 16 combinaciones paleta × modo calculado desde tokens.css (node --test).",
    ],
  },
  {
    title: "Observabilidad",
    scope: "Del ecosistema de microfrontends. Logs centralizados y trazas distribuidas de backend aparecen en el mapa Full Stack como arquitectura de referencia.",
    points: [
      "FRAME_ERROR propaga errores no capturados de cada frame al host.",
      "Bus de mensajes visible en cada laboratorio para inspeccionar el protocolo en vivo.",
      "Timeout de handshake con estado de error y reintento aislado por frame.",
    ],
  },
];

export default function ArchitecturePage() {
  return (
    <>
    <div className="container-pf py-12 sm:py-16">
      <p className="eyebrow">Architecture & engineering</p>
      <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]">
        <Scramble delay={120}>Cómo está construido este portafolio, y por qué.</Scramble>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        Este ecosistema es un proyecto demostrativo. Sus decisiones se documentan como ADRs con contexto, restricciones, alternativas y limitaciones.
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <EcosystemDiagram />
        <SequenceDiagram />
      </div>

      <section aria-labelledby="adr-title" className="mt-20">
        <h2 id="adr-title" className="text-2xl font-semibold text-foreground"><Scramble trigger="view">Architecture Decision Records</Scramble></h2>
        <div className="mt-6 grid gap-4">
          {adrs.map((adr) => (
            <Reveal key={adr.id} as="article" id={adr.id.toLowerCase()} className="scroll-mt-24 rounded-lg border border-border bg-surface p-5 sm:p-7" aria-labelledby={`${adr.id}-t`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs text-muted-foreground">{adr.id}</span>
                <span className="rounded-full border border-success/40 px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">{adr.status}</span>
              </div>
              <h3 id={`${adr.id}-t`} className="mt-2 text-xl font-semibold text-foreground">{adr.title}</h3>
              <dl className="mt-5 grid gap-5 text-[0.9375rem] leading-relaxed md:grid-cols-2">
                <div><dt className="eyebrow">Contexto</dt><dd className="mt-1 text-foreground">{adr.context}</dd></div>
                <div><dt className="eyebrow">Restricciones</dt><dd className="mt-1 text-foreground"><ul className="grid gap-1">{adr.constraints.map((c) => <li key={c}>{c}</li>)}</ul></dd></div>
                <div><dt className="eyebrow">Decisión</dt><dd className="mt-1 text-foreground">{adr.decision}</dd></div>
                <div><dt className="eyebrow">Implementación</dt><dd className="mt-1 text-foreground">{adr.implementation}</dd></div>
                <div><dt className="eyebrow">Ventajas</dt><dd className="mt-1 text-foreground"><ul className="grid gap-1">{adr.advantages.map((c) => <li key={c}>+ {c}</li>)}</ul></dd></div>
                <div><dt className="eyebrow">Limitaciones</dt><dd className="mt-1 text-foreground"><ul className="grid gap-1">{adr.limitations.map((c) => <li key={c}>− {c}</li>)}</ul></dd></div>
                <div className="md:col-span-2">
                  <dt className="eyebrow">Alternativas consideradas</dt>
                  <dd className="mt-2 grid gap-2">
                    {adr.alternatives.map((a) => (
                      <p key={a.option} className="rounded-md bg-surface-2 px-3 py-2 text-sm text-foreground">
                        <span className="font-medium">{a.option}:</span> <span className="text-muted-foreground">{a.reason}</span>
                      </p>
                    ))}
                  </dd>
                </div>
              </dl>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="strategies" className="mt-20">
        <h2 id="strategies" className="text-2xl font-semibold text-foreground"><Scramble trigger="view">Estrategias transversales</Scramble></h2>
        <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
          {STRATEGIES.map((s) => (
            <div key={s.title} className="bg-surface p-6">
              <h3 className="font-semibold text-foreground">{s.title}</h3>
              {s.scope ? <p className="mt-2 border-l-2 border-primary-ink pl-3 text-xs leading-relaxed text-foreground">{s.scope}</p> : null}
              <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-muted-foreground">
                {s.points.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
    <ArchitectureSection />
    </>
  );
}
