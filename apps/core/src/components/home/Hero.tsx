import Link from "next/link";
import { experiences, profile } from "@portfolio/content";
import { Arrow, ButtonLink } from "@/components/ui";
import { ScrambleText } from "@/components/ui/scramble-text";
import { ArchitectureFlow } from "./ArchitectureFlow";

/** Accesos directos: el visitante elige su recorrido sin desplazarse por toda la portada. */
const SHORTCUTS = [
  { href: "/projects", index: "01", label: "Proyectos", hint: "SDKs internos, Form.io/Prismic e integración entre cores" },
  { href: "/cockpit", index: "02", label: "Cockpit", hint: "Caso real anonimizado: frontend, BFF, microservicio, Oracle, MongoDB e IA" },
  { href: "/architecture", index: "03", label: "Arquitectura", hint: "Decisiones técnicas y ADRs" },
  { href: "/lab", index: "04", label: "Laboratorios", hint: "Demostraciones técnicas en React, Angular, Vue y Svelte" },
] as const;

/**
 * Especialización en el orden del CV y la carta: fortaleza principal, arquitectura y
 * plataformas, backend e integración, datos y, al final, la experiencia complementaria.
 */
const FOCUS = [
  { label: "React · Next.js · TypeScript · Frontend Architecture", note: "Especialización principal" },
  { label: "Atomic Design · SDKs · Form.io · Prismic", note: "Arquitectura y plataformas" },
  { label: "Java · Spring Boot · Node.js · REST · Service Bus", note: "Backend e integración" },
  { label: "Oracle · SQL · PL/SQL · MongoDB", note: "Datos" },
  { label: "Angular · Node.js · Microfrontends", note: "Experiencia complementaria" },
  { label: "Git · Azure DevOps", note: "Entrega" },
] as const;

export function Hero() {
  const current = experiences.find((e) => e.id === "nelumbo-sura");
  const email = profile.contact.find((c) => c.kind === "email");

  // Indicadores verificables: hechos del CV, sin cifras inferidas.
  const indicators = [
    { value: "Frontend Technical Lead", label: current ? `${current.company} · ${current.period.label}` : "" },
    { value: "Sector asegurador", label: "Proyectos para SURA México" },
    { value: `Desde ${profile.careerStartYear}`, label: "Trayectoria documentada en desarrollo web" },
    { value: "4 sectores", label: "Seguros, construcción, educación y salud" },
  ];

  return (
    <section data-component="Hero · components/home/Hero.tsx" aria-labelledby="hero-title" className="surface-ambient relative overflow-hidden">
      <div aria-hidden="true" className="grid-paper pointer-events-none absolute inset-0 -z-10 opacity-70" />
      <div className="container-pf pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-20">
        <p className="eyebrow pf-enter flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-2 text-foreground">
            <span aria-hidden="true" className="relative grid size-2 place-items-center">
              <span className="absolute size-2 animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
              <span className="size-1.5 rounded-full bg-accent" />
            </span>
            {profile.location}
          </span>
          <span aria-hidden="true">/</span>
          <span>{profile.roles[0]}</span>
          <span aria-hidden="true" className="hidden sm:inline">/</span>
          <span className="hidden sm:inline">{profile.headline}</span>
        </p>

        <h1 id="hero-title" className="hero-title pf-enter mt-6 text-hero font-semibold text-foreground sm:mt-8" style={{ animationDelay: "60ms" }}>
          <ScrambleText text="Aimar Bayona" delay={180} duration={1000} className="hero-name" />
        </h1>

        <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="pf-enter max-w-2xl text-2xl leading-snug text-foreground sm:text-[length:var(--text-3xl)] sm:leading-tight" style={{ animationDelay: "120ms" }}>
              Full Stack con especialización en arquitectura Frontend,{" "}
              <em className="font-display text-[1.12em] font-normal italic text-primary-ink">de la interfaz a los datos.</em>
            </p>
            <p className="pf-enter mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg" style={{ animationDelay: "160ms" }}>
              {profile.positioning}
            </p>

            <ul aria-label="Especialización" className="pf-enter mt-7 flex flex-wrap gap-2" style={{ animationDelay: "200ms" }}>
              {FOCUS.map((f, i) => (
                <li
                  key={f.label}
                  className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-3 pr-1.5 text-sm transition-colors duration-150 ${
                    i === 0 ? "border-primary/50 bg-primary-soft text-foreground" : "border-border bg-surface text-foreground hover:border-border-strong"
                  }`}
                >
                  {f.label}
                  <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">{f.note}</span>
                </li>
              ))}
            </ul>

            <div className="pf-enter mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
              <ButtonLink href="/projects" variant="primary">
                Explorar proyectos <Arrow />
              </ButtonLink>
              <ButtonLink href="/cv" variant="outline">
                Ver CV
              </ButtonLink>
              {email?.href ? (
                <a href={email.href} className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground">
                  {email.label}
                </a>
              ) : null}
            </div>
          </div>

          <div className="hero-aside pf-enter lg:col-span-5" style={{ animationDelay: "200ms" }}>
            <ArchitectureFlow />
          </div>
        </div>

        <nav aria-label="Accesos directos" className="hero-shortcuts pf-enter mt-14 lg:mt-16" style={{ animationDelay: "280ms" }}>
          <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {SHORTCUTS.map((s) => (
              <li key={s.href} className="bg-surface">
                <Link href={s.href} className="group/sc relative flex h-full min-h-24 flex-col justify-between gap-4 p-5 transition-colors duration-200 hover:bg-surface-2">
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-300 ease-emphasized group-hover/sc:scale-x-100 group-focus-visible/sc:scale-x-100" />
                  <span className="flex items-center justify-between">
                    <span className="font-mono text-xs text-subtle-foreground">{s.index}</span>
                    <Arrow className="text-muted-foreground transition-[transform,color] duration-200 group-hover/sc:translate-x-1 group-hover/sc:text-foreground" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold text-foreground">{s.label}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{s.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <dl className="mt-10 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {indicators.map((item) => (
            <div key={item.value} className="flex flex-col-reverse">
              <dt className="mt-1 text-sm text-muted-foreground">{item.label}</dt>
              <dd className="text-lg font-semibold text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
