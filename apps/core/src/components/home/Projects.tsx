import Link from "next/link";
import { experiences, projects } from "@portfolio/content";
import { Arrow, ButtonLink, EvidenceBadge, Reveal, Section } from "@/components/ui";

/**
 * Índice editorial de proyectos en la portada. Cada proyecto tiene su propia página de
 * historia (/projects/[id]); aquí sólo se invita a entrar.
 */
export function Projects() {
  const featured = projects.find((p) => p.id === "integracion-cores") ?? projects[0]!;
  const rest = projects.filter((p) => p.id !== featured.id);
  const exp = experiences.find((e) => e.id === featured.experienceId);

  return (
    <Section
      id="proyectos"
      index="02"
      eyebrow="Proyectos seleccionados"
      title="Problema, decisión y evidencia, proyecto por proyecto."
      intro={<p>Lo que no consta en el CV se marca como no documentado. El ecosistema de este portafolio figura aparte, como proyecto demostrativo.</p>}
      aside={
        <ButtonLink href="/projects" variant="outline">
          Todos los proyectos <Arrow />
        </ButtonLink>
      }
    >
      <Reveal>
        <Link
          href={`/projects/${featured.id}`}
          className="group/f relative grid gap-6 overflow-hidden rounded-lg bg-surface-inverse p-6 text-inverse-foreground sm:p-8 md:grid-cols-[1fr_auto] md:items-end"
        >
          <span aria-hidden="true" className="absolute -right-10 -top-10 size-48 rounded-full border border-[color-mix(in_srgb,var(--color-text-inverse)_15%,transparent)] transition-transform duration-500 ease-emphasized group-hover/f:scale-125" />
          <span className="relative">
            <span className="font-mono text-xs uppercase tracking-[var(--tracking-label)] text-accent-inverse">Destacado · {exp?.company}</span>
            <span className="mt-3 block text-2xl font-semibold leading-tight sm:text-[length:var(--text-2xl)]">{featured.name}</span>
            <span className="mt-2 block max-w-xl leading-relaxed opacity-80">{featured.problem}</span>
            <span className="mt-4 flex flex-wrap gap-1.5">
              {featured.stack.map((s) => (
                <span key={s} className="rounded-sm border border-[color-mix(in_srgb,var(--color-text-inverse)_25%,transparent)] px-2 py-0.5 font-mono text-[0.6875rem]">
                  {s}
                </span>
              ))}
            </span>
          </span>
          <span className="relative inline-flex items-center gap-2 text-sm font-medium">
            Leer la historia
            <Arrow className="transition-transform duration-200 group-hover/f:translate-x-1" />
          </span>
        </Link>
      </Reveal>

      <ol className="projects-rest mt-3 divide-y divide-border overflow-hidden rounded-lg border border-border">
        {rest.map((p, i) => (
          <Reveal as="li" key={p.id} delay={i * 40}>
            <Link href={`/projects/${p.id}`} className="group/p relative flex items-start gap-4 bg-surface p-5 transition-colors duration-150 hover:bg-surface-2">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 origin-top scale-y-0 bg-accent transition-transform duration-300 ease-emphasized group-hover/p:scale-y-100 group-focus-visible/p:scale-y-100" />
              <span className="mt-1 font-mono text-xs text-subtle-foreground">{String(i + 2).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{p.name}</span>
                  <EvidenceBadge level={p.evidence} />
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{p.tagline}</span>
                <span className="mt-2 block font-mono text-[0.6875rem] text-subtle-foreground">{p.stack.slice(0, 5).join(" · ")}</span>
              </span>
              <Arrow className="mt-1 shrink-0 text-muted-foreground transition-transform duration-200 group-hover/p:translate-x-1 group-hover/p:text-foreground" />
            </Link>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
