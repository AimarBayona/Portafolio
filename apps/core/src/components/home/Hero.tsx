import { experiences, profile } from "@portfolio/content";
import { Arrow, ButtonLink } from "@/components/ui";
import { StackStrata } from "./StackStrata";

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
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden="true" className="grid-paper pointer-events-none absolute inset-0 -z-10 opacity-70" />
      <div className="container-pf grid gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-24">
        <div className="lg:col-span-7">
          <p className="eyebrow pf-enter flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 text-foreground">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              {profile.location}
            </span>
            <span aria-hidden="true">/</span>
            <span>{profile.roles[0]}</span>
          </p>
          <h1 id="hero-title" className="pf-enter mt-6 text-display font-semibold text-foreground" style={{ animationDelay: "60ms" }}>
            {profile.name}
            <span className="mt-3 block text-[0.5em] font-normal leading-tight text-muted-foreground">
              Arquitectura Frontend para aplicaciones corporativas, <span className="text-foreground">de la interfaz a los datos.</span>
            </span>
          </h1>
          <p className="pf-enter mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground" style={{ animationDelay: "120ms" }}>
            {profile.positioning}
          </p>
          <div className="pf-enter mt-8 flex flex-wrap gap-3" style={{ animationDelay: "180ms" }}>
            <ButtonLink href="/#proyectos" variant="primary">
              Ver proyectos <Arrow />
            </ButtonLink>
            <ButtonLink href="/architecture" variant="outline">
              Arquitectura y decisiones
            </ButtonLink>
            <ButtonLink href="/cv" variant="ghost">
              CV
            </ButtonLink>
            {email?.href ? (
              <a href={email.href} className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline decoration-border-strong underline-offset-4 hover:text-foreground">
                {email.label}
              </a>
            ) : null}
          </div>
        </div>

        <div className="pf-enter lg:col-span-5" style={{ animationDelay: "160ms" }}>
          <StackStrata />
        </div>

        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
          {indicators.map((item) => (
            <div key={item.value} className="flex flex-col-reverse bg-background/95 p-5">
              <dt className="mt-1 text-sm text-muted-foreground">{item.label}</dt>
              <dd className="text-lg font-semibold text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
