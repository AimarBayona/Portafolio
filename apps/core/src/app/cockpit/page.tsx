import { AI_GUARDRAILS, CASE_LAYERS, CASE_LIMITATIONS, CASE_OMISSIONS, COCKPIT_CASE_SOURCE } from "@portfolio/content";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AiStateMachine, GateEvaluator } from "@/components/cockpit/case/AiFlow";
import { CaseArchitecture } from "@/components/cockpit/case/CaseArchitecture";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Cockpit · cómo trabajo",
  description:
    "Caso real documentado: consola de ingeniería con React, un BFF Express, MongoDB, un microservicio Spring Boot sobre funciones PL/SQL de Oracle y un flujo de IA con especificación, rama aislada, build, pruebas, Postman, quality gate y revisión humana.",
  alternates: { canonical: "/cockpit" },
};

const SECTIONS = [
  { id: "problema", label: "Problema" },
  { id: "arquitectura", label: "Arquitectura" },
  { id: "datos", label: "Datos" },
  { id: "ia", label: "Flujo con IA" },
  { id: "gate", label: "Quality gate" },
  { id: "controles", label: "Controles" },
  { id: "limites", label: "Limitaciones" },
] as const;

function Section({ id, n, title, intro, children }: { id: (typeof SECTIONS)[number]["id"]; n: number; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-24 border-t border-border py-12" data-component={`Cockpit/${id} · app/cockpit/page.tsx`}>
      <p className="font-mono text-xs text-subtle-foreground">{String(n).padStart(2, "0")}</p>
      <h2 id={`${id}-t`} className="text-2xl font-semibold text-foreground">{title}</h2>
      {intro ? <div className="mt-2 max-w-3xl text-muted-foreground">{intro}</div> : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Esquema simplificado (escrito para esta página) del patrón aplicado en la herramienta. */
const GATEWAY_SKETCH = `// La IA propone; el orquestador valida; las herramientas ejecutan.
function createToolGateway(profile: ExecutionProfile) {
  const allow = (tool: Tool) => {
    if (!profile.allowedTools.includes(tool)) throw new HttpError(403, \`Tool no autorizada: \${tool}\`);
  };
  return {
    prepareBranch: (repo, tk) => { allow("git"); return git.checkoutNew(repo, \`feature/TK-\${tk}\`, profile.git.base); }, // sin push
    build: (repo) => { allow("shell"); return run(profile.build.command, repo, profile.allowedCommands); },     // 5 min, salida truncada
    tests: (repo) => { allow("shell"); return run(profile.tests.command, repo, profile.allowedCommands); },
    samples: () => { allow("mongo-read"); return mongo.find({ limit: 50 }); },                                // sólo lectura
  };
}`;

const PERSISTENCE = [
  { store: "Oracle (del proyecto)", owner: "Microservicio", holds: "Datos y reglas del dominio en paquetes PL/SQL", why: "Es la base de datos del negocio; la herramienta sólo la alcanza a través de la API." },
  { store: "MongoDB (de la herramienta)", owner: "BFF", holds: "Historial de peticiones, caché de tareas, notas, borradores de prompts, ejecuciones del flujo de IA", why: "Registros heterogéneos que cambian de forma; no necesitan transacciones entre colecciones." },
  { store: "Sistema de archivos + Git", owner: "Orquestador", holds: "Artefactos por tarea (JSON y Markdown) y la rama de trabajo", why: "Quedan junto al código, versionables y legibles por el equipo y por el agente del editor." },
];

export default function CockpitPage() {
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Cockpit" }]}
        eyebrow="Cockpit · caso real"
        title="La consola con la que trabajo: frontend, BFF, microservicio, bases de datos e IA en un mismo flujo."
        intro={
          <p>
            Herramienta que construí para mi trabajo diario en un proyecto del sector asegurador. Esta página explica cómo está hecha y cómo se integra con
            cada pieza. {CASE_OMISSIONS}
          </p>
        }
      />

      <p className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-ev-professional" />
        {COCKPIT_CASE_SOURCE.note}
      </p>

      <nav aria-label="Secciones del caso" className="mt-8">
        <ol className="flex flex-wrap gap-1">
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:bg-surface-2 hover:text-foreground">
                <span className="font-mono text-[0.6875rem] text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                {s.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Section id="problema" n={1} title="El problema">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Probar un microservicio en tres ambientes", "Cada operación de la API debía probarse en LOCAL, DEV y QA, y cada una ejecuta una función PL/SQL distinta. Sin un sitio común, el historial de pruebas quedaba disperso."],
            ["Preparar cada tarea", "Leer la historia en Azure DevOps, reunir criterios, redactar el plan, preparar la rama, los casos de prueba y la colección de Postman: trabajo repetido en cada tarea."],
            ["Usar IA sin perder el control", "Los asistentes ayudan a planificar, documentar y probar, pero sólo si reciben el contexto real de la tarea y si su resultado se verifica antes de llegar al repositorio."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-lg border border-border bg-surface p-5">
              <h3 className="font-semibold text-foreground">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="arquitectura"
        n={2}
        title="Arquitectura e integración"
        intro={<p>{CASE_LAYERS.length} piezas. Selecciona una para ver su responsabilidad y sus conexiones, o sigue una petición de prueba de la consola a Oracle.</p>}
      >
        <CaseArchitecture />
      </Section>

      <Section id="datos" n={3} title="Tres sitios donde se guardan datos, cada uno por una razón" intro={<p>Separar la memoria de la herramienta de la base de datos del negocio fue la primera decisión.</p>}>
        <div tabIndex={0} className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <caption className="sr-only">Almacenes de datos del caso</caption>
            <thead className="bg-surface-2 text-xs text-muted-foreground">
              <tr>
                {["Almacén", "Lo usa", "Qué guarda", "Por qué ahí"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERSISTENCE.map((p) => (
                <tr key={p.store} className="border-t border-border align-top">
                  <th scope="row" className="px-4 py-3 font-medium text-foreground">{p.store}</th>
                  <td className="px-4 py-3 text-muted-foreground">{p.owner}</td>
                  <td className="px-4 py-3 text-foreground">{p.holds}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        id="ia"
        n={4}
        title="Cómo trabajo con la IA"
        intro={
          <p>
            Dos modos. El habitual compone un prompt desde la tarea con una plantilla (backend, frontend, PL/SQL, casos de prueba, Swagger, revisión de calidad…)
            y lo uso con el asistente; la respuesta se guarda y prepara la rama y la documentación. El modo completo, opcional, encadena los estados de abajo.
            Recorrido ilustrativo: no ejecuta nada.
          </p>
        }
      >
        <AiStateMachine />
      </Section>

      <Section id="gate" n={5} title="Quality gate" intro={<p>Las mismas reglas que aplica la herramienta, reescritas para esta página y cubiertas por pruebas. Cambia los resultados y observa la decisión.</p>}>
        <GateEvaluator />
      </Section>

      <Section id="controles" n={6} title="Controles: hasta dónde llega la automatización">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <dl className="grid content-start gap-px overflow-hidden rounded-lg border border-border bg-border">
            {AI_GUARDRAILS.map((g) => (
              <div key={g.rule} className="bg-surface p-4">
                <dt className="font-semibold text-foreground">{g.rule}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{g.how}</dd>
              </div>
            ))}
          </dl>
          <div className="grid content-start gap-2">
            <p className="eyebrow">Patrón, en esquema</p>
            <pre tabIndex={0} className="overflow-x-auto rounded-lg border border-border bg-surface-2 p-4 font-mono text-xs leading-relaxed text-foreground">{GATEWAY_SKETCH}</pre>
            <p className="text-xs text-muted-foreground">Esquema escrito para esta página; el código original es privado.</p>
          </div>
        </div>
      </Section>

      <Section id="limites" n={7} title="Limitaciones">
        <ul className="grid max-w-3xl gap-2">
          {CASE_LIMITATIONS.map((l) => (
            <li key={l} className="flex gap-3 text-muted-foreground">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-border-strong" />
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted-foreground">
          ¿Buscas la integración del propio portafolio (host Next.js y cuatro microfrontends) observada en vivo? Está en el{" "}
          <Link href="/lab/monitor" className="text-foreground underline decoration-border-strong underline-offset-4">monitor del ecosistema</Link>.
        </p>
      </Section>
    </div>
  );
}
