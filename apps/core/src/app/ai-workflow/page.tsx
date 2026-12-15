import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "IA en el flujo de trabajo",
  description:
    "Cómo se usa un asistente de código basado en LLM en este repositorio: qué se le delega, qué revisa una persona y un caso documentado con propuesta, problemas encontrados, cambios y validación.",
  alternates: { canonical: "/ai-workflow" },
};

const RULES = [
  ["Delegable", "Borradores de código y de documentación, refactorizaciones mecánicas, exploración del repositorio, primeras versiones de pruebas."],
  ["No delegable", "Datos profesionales (salen del CV, nunca del modelo), decisiones de arquitectura, aceptación de un cambio, cualquier cosa que toque secretos."],
  ["Revisión obligatoria", "Todo cambio pasa por lectura humana del diff y por las mismas comprobaciones que el código escrito a mano: tipos estrictos, lint, pruebas y build."],
  ["Evidencia", "Una afirmación técnica de la propuesta sólo se acepta si se puede comprobar en el código, en una prueba o en la documentación oficial."],
] as const;

/**
 * Inventario de asistentes: sólo los que constan en el código revisado de la consola profesional
 * (Cockpit) o en este repositorio. Cada uno con dónde se usa y para qué proceso.
 */
const TOOLS = [
  { name: "Claude Code", where: "Este repositorio", process: "Asistente de código en terminal: explora el monorepo, propone cambios y ejecuta las comprobaciones (tsc, lint, pruebas, build). Sigue AGENTS.md." },
  { name: "ChatGPT", where: "Consola profesional", process: "Destino de las plantillas del Prompt Studio: plan técnico, alcance, riesgos, casos de prueba y documentación a partir del contexto de la tarea." },
  { name: "Claude", where: "Consola profesional", process: "Mismas plantillas, copiando el prompt; se elige el modelo por tarea y una persona revisa siempre el resultado." },
  { name: "Gemini", where: "Consola profesional", process: "Alternativa para las mismas plantillas, copiando el prompt." },
  { name: "Cursor", where: "Consola profesional", process: "Otro destino de las mismas plantillas, copiando el prompt compuesto con los datos de la tarea al editor." },
  { name: "API de OpenAI (opcional)", where: "Consola profesional · servidor", process: "Ejecución desde el BFF cuando hay clave configurada; la clave nunca llega al navegador." },
] as const;

type Step = { label: string; body: string };

const CASE: Step[] = [
  {
    label: "Problema",
    body: "Ofrecer seis composiciones del sitio (editorial, workspace, bento, minimal, corporativa, inmersiva) que cambien navegación y jerarquía, no sólo colores, sin duplicar el contenido profesional.",
  },
  {
    label: "Propuesta inicial",
    body: "Un layout de Next.js por composición, mediante grupos de rutas, y la composición elegida guardada en localStorage y aplicada tras la hidratación.",
  },
  {
    label: "Problemas encontrados en la revisión",
    body: "1) Cambiar de grupo de rutas desmonta el árbol: un microfrontend abierto en /lab perdería su estado. 2) Aplicar la composición tras hidratar produce un destello de la composición por defecto. 3) Seis layouts completos duplicarían el marcado de cabecera y navegación.",
  },
  {
    label: "Cambios",
    body: "Un único layout con todas las piezas del shell en posiciones fijas del árbol; el atributo data-layout, fijado antes del pintado por un script generado desde el esquema de preferencias, decide qué se ve. Las portadas alternativas se cargan bajo demanda a partir de una vista derivada del modelo de contenido.",
  },
  {
    label: "Validación",
    body: "Tipos estrictos y lint del host, pruebas del paquete de contratos (validación, importación y enlace compartido de preferencias) y build completo del monorepo. Durante la entrega el lint detectó un setState síncrono dentro de un efecto y el build detectó una lectura de disco no cacheada que impedía prerenderizar /cockpit; ambos se corrigieron antes de aceptar el cambio.",
  },
  {
    label: "Decisión final",
    body: "Aceptada y documentada como ADR-007. Limitación asumida: las portadas alternativas se renderizan en cliente, de modo que los buscadores indexan la editorial.",
  },
];

export default function AiWorkflowPage() {
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "IA en el flujo de trabajo" }]}
        eyebrow="Ingeniería asistida"
        title="El asistente propone; la revisión y las pruebas deciden."
        intro={
          <p>
            Este portafolio se desarrolla con ayuda de un asistente de código basado en LLM. Esta página describe cómo se usa en este repositorio. El uso en el
            trabajo profesional, con su herramienta y sus controles, está documentado en el{" "}
            <Link href="/cockpit" className="text-foreground underline decoration-border-strong underline-offset-4">Cockpit</Link>.
          </p>
        }
      />

      <section aria-labelledby="rules-t" className="mt-14">
        <h2 id="rules-t" className="text-2xl font-semibold text-foreground">Reglas de uso</h2>
        <dl className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          {RULES.map(([k, v]) => (
            <div key={k} className="bg-surface p-5">
              <dt className="font-semibold text-foreground">{k}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="tools-t" className="mt-16">
        <h2 id="tools-t" className="text-2xl font-semibold text-foreground">Inventario de asistentes</h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Sólo lo que consta en el código revisado de la consola profesional y en este repositorio. El flujo completo, con estados y controles, está en el{" "}
          <Link href="/cockpit#ia" className="text-foreground underline decoration-border-strong underline-offset-4">Cockpit</Link>.
        </p>
        <div tabIndex={0} role="region" aria-label="Inventario de asistentes de IA" className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-surface-2 text-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Asistente</th>
                <th scope="col" className="px-4 py-3 font-semibold">Dónde</th>
                <th scope="col" className="px-4 py-3 font-semibold">Para qué proceso</th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((t) => (
                <tr key={t.name} className="border-t border-border align-top">
                  <th scope="row" className="whitespace-nowrap px-4 py-3 font-medium text-foreground">{t.name}</th>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{t.where}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.process}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="case-t" className="mt-16">
        <h2 id="case-t" className="text-2xl font-semibold text-foreground">Caso: estrategias de composición del sitio</h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">Recorrido completo de una propuesta asistida, desde el problema hasta la decisión registrada.</p>
        <ol className="mt-8 grid gap-0 border-l border-border">
          {CASE.map((s, i) => (
            <li key={s.label} className="relative pb-8 pl-8 last:pb-0">
              <span aria-hidden="true" className="absolute -left-[0.4rem] top-1.5 size-3 rounded-full border-2 border-background bg-primary" />
              <p className="font-mono text-xs text-subtle-foreground">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="font-semibold text-foreground">{s.label}</h3>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="repo-t" className="mt-16 rounded-lg border border-border bg-surface p-6">
        <h2 id="repo-t" className="text-xl font-semibold text-foreground">Un repositorio legible también para agentes</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          AGENTS.md resume las reglas del monorepo (integridad del contenido, carpetas con mayúsculas, sin nuevas dependencias sin justificación) y{" "}
          <a href="/llms.txt" className="text-foreground underline decoration-border-strong underline-offset-4">/llms.txt</a> indexa las páginas públicas. Las
          decisiones están en las{" "}
          <Link href="/architecture" className="text-foreground underline decoration-border-strong underline-offset-4">ADR</Link> y el protocolo entre host y
          microfrontends tiene pruebas de contrato en packages/contracts.
        </p>
      </section>
    </div>
  );
}
