import { profile } from "@portfolio/content";
import { Scramble } from "@/components/ui/scramble-text";
import { Arrow, ButtonAnchor, ButtonLink } from "@/components/ui";
import { CopyButton } from "@/components/ui/copy-button";

export function Contact() {
  const email = profile.contact.find((c) => c.kind === "email");
  const links = profile.contact.filter((c) => c.public && c.href && c.kind !== "email");
  return (
    <section id="contacto" aria-labelledby="contacto-title" className="border-t border-border bg-surface-inverse text-inverse-foreground">
      <div className="container-pf grid gap-10 py-[var(--space-section)] lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[var(--tracking-label)] opacity-70">07 — Contacto</p>
          <h2 id="contacto-title" className="mt-4 text-3xl font-semibold leading-tight sm:text-[length:var(--text-3xl)]">
            <Scramble trigger="view" duration={1000}>Abierto a oportunidades en Frontend, Full Stack y arquitectura.</Scramble>
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed opacity-75">
            Interés en asumir responsabilidades de mayor impacto técnico, arquitectura y liderazgo. {profile.location}.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-3 lg:col-span-5">
          {email?.href ? (
            <div className="flex flex-wrap items-center gap-3">
              <ButtonAnchor href={email.href} className="min-w-0 flex-1 justify-between !bg-background !text-foreground hover:!opacity-90 sm:flex-none">
                <span className="truncate">{email.label}</span> <Arrow />
              </ButtonAnchor>
              <CopyButton
                text={email.label}
                label={`Copiar correo ${email.label}`}
                what="Correo"
                className="min-h-11 !border-[color-mix(in_srgb,var(--color-text-inverse)_35%,transparent)] !px-4 !text-inverse-foreground hover:!border-[color-mix(in_srgb,var(--color-text-inverse)_70%,transparent)]"
              />
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/cv" variant="outline" className="!border-[color-mix(in_srgb,var(--color-text-inverse)_35%,transparent)] !text-inverse-foreground hover:!bg-[color-mix(in_srgb,var(--color-text-inverse)_10%,transparent)]">
              CV imprimible / PDF
            </ButtonLink>
            {links.map((l) => (
              <ButtonAnchor key={l.kind} href={l.href!} target="_blank" rel="noopener noreferrer" variant="outline" className="!text-inverse-foreground">
                {l.label}
              </ButtonAnchor>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
