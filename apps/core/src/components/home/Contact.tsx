import { profile, type ContactLink } from "@portfolio/content";
import { Scramble } from "@/components/ui/scramble-text";
import { Arrow, ButtonAnchor, ButtonLink } from "@/components/ui";
import { CopyButton } from "@/components/ui/copy-button";
import { CV_PDF } from "@/config/site";

const outlineInverse =
  "!border-[color-mix(in_srgb,var(--color-text-inverse)_35%,transparent)] !text-inverse-foreground hover:!bg-[color-mix(in_srgb,var(--color-text-inverse)_10%,transparent)]";
const copyInverse =
  "min-h-11 !border-[color-mix(in_srgb,var(--color-text-inverse)_35%,transparent)] !px-4 !text-inverse-foreground hover:!border-[color-mix(in_srgb,var(--color-text-inverse)_70%,transparent)]";

/** Canal directo (correo o teléfono): acción principal + copiar al portapapeles. */
function Channel({ link, kind, what, copyText }: { link: ContactLink; kind: string; what: string; copyText: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ButtonAnchor href={link.href!} className="min-w-0 flex-1 justify-between !bg-background !text-foreground hover:!opacity-90 sm:flex-none">
        <span className="flex min-w-0 items-baseline gap-3">
          <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">{kind}</span>
          <span className="truncate">{link.label}</span>
        </span>
        <Arrow />
      </ButtonAnchor>
      <CopyButton text={copyText} label={`Copiar ${what.toLowerCase()} ${link.label}`} what={what} className={copyInverse} />
    </div>
  );
}

export function Contact() {
  const email = profile.contact.find((c) => c.kind === "email" && c.public && c.href);
  const phone = profile.contact.find((c) => c.kind === "phone" && c.public && c.href);
  // Perfiles externos (LinkedIn, GitHub…): sólo los que tienen URL documentada.
  const links = profile.contact.filter((c) => c.public && c.href && c.kind !== "email" && c.kind !== "phone");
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
          {email ? <Channel link={email} kind="Correo" what="Correo" copyText={email.label} /> : null}
          {phone ? <Channel link={phone} kind="Tel." what="Teléfono" copyText={phone.label} /> : null}
          <div className="flex flex-wrap gap-3">
            <ButtonAnchor href={CV_PDF.href} download={CV_PDF.fileName} variant="outline" className={outlineInverse}>
              Descargar CV (PDF)
            </ButtonAnchor>
            <ButtonLink href="/cv" variant="outline" className={outlineInverse}>
              CV web
            </ButtonLink>
            {links.map((l) => (
              <ButtonAnchor key={l.kind} href={l.href!} target="_blank" rel="noopener noreferrer" variant="outline" className={outlineInverse}>
                {l.label}
              </ButtonAnchor>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
