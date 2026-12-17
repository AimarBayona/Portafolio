import Link from "next/link";
import { EVIDENCE_LABEL, EVIDENCE_SHORT, experiences, profile, technologies, type EvidenceLevel, type Technology } from "@portfolio/content";
import { Arrow, Reveal } from "@/components/ui";
import { Scramble } from "@/components/ui/scramble-text";

type Group = { id: string; title: string; line: string; names: string[]; href: string };

/** Agrupación editorial; cada nombre se resuelve contra `technologies` (lo que no está, no se muestra). */
const FEATURED: Group = {
  id: "frontend",
  title: "Frontend",
  line: "Fortaleza principal: aplicaciones corporativas, componentes reutilizables y arquitectura de interfaz.",
  names: ["React", "Next.js", "TypeScript", "JavaScript", "MUI", "Tailwind CSS", "SCSS"],
  href: "/engineering/frontend",
};

/** Frontend complementario: fuera de la fortaleza principal, como en el CV. */
const COMPLEMENTARY = ["Angular"];

const GROUPS: Group[] = [
  { id: "arch", title: "Arquitectura", line: "Estándares, SDKs y plataformas para varias aplicaciones.", names: ["Arquitectura modular", "Atomic Design", "SDKs y librerías internas", "Microfrontends", "Form.io", "Prismic"], href: "/architecture" },
  { id: "services", title: "Servicios e integración", line: "Lógica de negocio y sincronización entre sistemas.", names: ["Java", "Spring Boot", "Node.js", "Express", "APIs REST", "Service Bus"], href: "/engineering/backend" },
  { id: "data", title: "Datos", line: "Consultas, lógica y mantenimiento de información.", names: ["Oracle", "PL/SQL", "SQL", "MongoDB", "MySQL", "Prisma", "Mongoose", "PostgreSQL"], href: "/engineering/data" },
  { id: "delivery", title: "Entrega y calidad", line: "Releases coordinados y herramientas de equipo.", names: ["Git", "Azure DevOps", "Jest", "JUnit", "Postman", "Swagger", "Scrum"], href: "/projects" },
];

/** Alias entre el nombre de la tecnología y cómo figura en el stack de cada experiencia. */
const ALIAS: Record<string, string[]> = { "APIs REST": ["REST"] };

const norm = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

function resolve(names: string[]) {
  return names
    .map((name) => technologies.find((t) => t.name === name))
    .filter((t): t is Technology => Boolean(t))
    .map((t) => {
      const keys = [t.name, ...(ALIAS[t.name] ?? [])].map(norm);
      const where = [...new Set(experiences.filter((e) => e.stack.some((s) => keys.includes(norm(s)))).map((e) => e.company))];
      return { ...t, where };
    });
}

type Resolved = ReturnType<typeof resolve>[number];

const DOT: Record<EvidenceLevel, string> = {
  professional: "bg-ev-professional",
  complementary: "bg-ev-complementary",
  skill: "bg-ev-skill",
  demo: "bg-ev-demo",
};

function describe(t: Resolved): string {
  if (t.where.length) return `${EVIDENCE_LABEL[t.evidence]} · ${t.where.join(" · ")}`;
  if (t.evidence === "demo") return `${EVIDENCE_LABEL.demo} · laboratorios de este portafolio`;
  return EVIDENCE_LABEL[t.evidence];
}

function Chip({ t, inverse = false, large = false }: { t: Resolved; inverse?: boolean; large?: boolean }) {
  const strong = t.evidence === "professional";
  return (
    <li className="tooltip-host relative">
      <span
        className={`inline-flex items-center gap-2 rounded-full border transition-[transform,border-color,background-color] duration-300 ease-emphasized hover:-translate-y-0.5 ${large ? "px-3.5 py-1.5 text-sm" : "px-3 py-1 text-[0.8125rem]"} ${
          inverse
            ? "border-[color-mix(in_srgb,var(--color-text-inverse)_25%,transparent)] hover:border-[color-mix(in_srgb,var(--color-text-inverse)_60%,transparent)]"
            : strong
              ? "border-border-strong bg-surface text-foreground hover:border-foreground"
              : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground"
        }`}
      >
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${DOT[t.evidence]}`} />
        <span className={strong ? "font-medium" : ""}>{t.name}</span>
        <span className="sr-only">: {describe(t)}</span>
      </span>
      <span aria-hidden="true" className="tooltip pointer-events-none absolute bottom-full left-1/2 z-[var(--z-raised)] mb-2 w-max max-w-64 rounded-md bg-surface-inverse px-3 py-2 ring-1 ring-[color-mix(in_srgb,var(--color-text-inverse)_30%,transparent)] text-xs leading-relaxed text-inverse-foreground shadow-lg">
        <span className="block font-mono text-[0.625rem] uppercase tracking-wider opacity-70">{EVIDENCE_SHORT[t.evidence]}</span>
        {t.where.length ? t.where.join(" · ") : describe(t)}
      </span>
    </li>
  );
}

/** Esquinas de encuadre: el "marco técnico" que da nombre a la sección. */
function Corners() {
  const c = "absolute size-4 border-primary-ink";
  return (
    <span aria-hidden="true" className="pointer-events-none">
      <span className={`${c} -left-px -top-px rounded-tl-xl border-l-2 border-t-2`} />
      <span className={`${c} -right-px -top-px rounded-tr-xl border-r-2 border-t-2`} />
      <span className={`${c} -bottom-px -left-px rounded-bl-xl border-b-2 border-l-2`} />
      <span className={`${c} -bottom-px -right-px rounded-br-xl border-b-2 border-r-2`} />
    </span>
  );
}

/**
 * Habilidades enmarcadas: cada tecnología con su nivel de evidencia y, cuando consta, la
 * organización donde se usó (cruce con el stack de cada experiencia). Nada de porcentajes.
 */
export function SkillsFrame() {
  const featured = resolve(FEATURED.names);
  const complementary = resolve(COMPLEMENTARY);
  const groups = GROUPS.map((g) => ({ ...g, items: resolve(g.names) }));
  const all = [...featured, ...complementary, ...groups.flatMap((g) => g.items)];
  const professional = all.filter((t) => t.evidence === "professional").length;
  const orgs = new Set(experiences.filter((e) => e.period.start).map((e) => e.company)).size;
  const levels: EvidenceLevel[] = ["professional", "complementary", "skill", "demo"];

  return (
    <section data-component="SkillsFrame · components/home/SkillsFrame.tsx" aria-labelledby="skills-title" className="border-t border-border py-[var(--space-section)]">
      <div className="container-pf">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-border-strong" />
              Stack con evidencia
            </p>
            <h2 id="skills-title" className="mt-4 text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]">
              <Scramble trigger="view" duration={850}>
                Cada tecnología, <em className="font-display font-normal italic text-primary-ink">con la organización donde se usó.</em>
              </Scramble>
            </h2>
          </div>
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border lg:col-span-5">
            {[
              { v: String(professional), k: "tecnologías con uso profesional" },
              { v: String(orgs), k: "organizaciones" },
              { v: String(profile.careerStartYear), k: "inicio de trayectoria" },
            ].map((s) => (
              <div key={s.k} className="flex flex-col-reverse bg-surface p-4">
                <dt className="mt-1 text-xs leading-snug text-muted-foreground">{s.k}</dt>
                <dd className="font-display text-4xl italic leading-none text-foreground">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mt-10 rounded-xl border border-border bg-[color-mix(in_srgb,var(--color-surface)_55%,transparent)] p-2 sm:p-3">
          <Corners />
          <div className="grid gap-2 sm:gap-3 lg:grid-cols-12">
            <Reveal className="spotlight rounded-lg bg-surface-inverse p-6 text-inverse-foreground sm:p-8 lg:col-span-5">
              <div className="flex items-start justify-between gap-4">
                <p className="font-mono text-xs uppercase tracking-[var(--tracking-label)] text-accent-inverse">01 · Fortaleza principal</p>
                <Link href={FEATURED.href} aria-label="Ingeniería Frontend en detalle" data-tip="Ver en detalle" className="group/fl grid size-9 shrink-0 place-items-center rounded-full border border-[color-mix(in_srgb,var(--color-text-inverse)_30%,transparent)] transition-[transform,background-color,color] duration-300 ease-emphasized hover:-rotate-45 hover:bg-[var(--color-text-inverse)] hover:text-[var(--color-surface-inverse)]">
                  <Arrow className="size-3.5" />
                </Link>
              </div>
              <h3 className="mt-6 font-display text-5xl italic leading-none sm:text-6xl">{FEATURED.title}</h3>
              <p className="mt-4 max-w-md leading-relaxed opacity-80">{FEATURED.line}</p>
              <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tecnologías frontend">
                {featured.map((t) => (
                  <Chip key={t.name} t={t} inverse large />
                ))}
              </ul>
              {complementary.length ? (
                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[color-mix(in_srgb,var(--color-text-inverse)_18%,transparent)] pt-5">
                  <p className="font-mono text-[0.6875rem] uppercase tracking-[var(--tracking-label)] opacity-70">Frontend complementario</p>
                  <ul className="flex flex-wrap gap-2" aria-label="Frontend complementario">
                    {complementary.map((t) => (
                      <Chip key={t.name} t={t} inverse />
                    ))}
                  </ul>
                </div>
              ) : null}
            </Reveal>

            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:col-span-7">
              {groups.map((g, i) => (
                <Reveal key={g.id} delay={80 + i * 70} className="spotlight flex flex-col rounded-lg border border-border bg-surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-mono text-xs text-subtle-foreground">{String(i + 2).padStart(2, "0")}</p>
                    <Link href={g.href} className="link-draw text-xs text-muted-foreground hover:text-foreground">
                      Ver detalle <span aria-hidden="true">→</span>
                      <span className="sr-only"> de {g.title}</span>
                    </Link>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-foreground">{g.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{g.line}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`Tecnologías: ${g.title}`}>
                    {g.items.map((t) => (
                      <Chip key={t.name} t={t} />
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="Leyenda de evidencia">
            {levels.map((l) => (
              <li key={l} className="flex items-center gap-2">
                <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT[l]}`} />
                {EVIDENCE_LABEL[l]}
              </li>
            ))}
          </ul>
          <Link href="/engineering" className="group/btn inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <span className="link-draw">Mapa completo de ingeniería</span>
            <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
