import type { Metadata } from "next";
import { Scramble } from "@/components/ui/scramble-text";
import { capabilities, experiences, profile, projects } from "@portfolio/content";
import { ButtonAnchor } from "@/components/ui";
import { CV_PDF } from "@/config/site";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = {
  title: "CV",
  description: `Hoja de vida de ${profile.name}: ${profile.headline}.`,
  alternates: { canonical: "/cv" },
};

/**
 * CV generado desde el modelo de contenido, más la descarga del PDF (redactado). La versión
 * web y el PDF publicado no reproducen datos de contacto de terceros.
 */
export default function CvPage() {
  const email = profile.contact.find((c) => c.kind === "email");
  const phone = profile.contact.find((c) => c.kind === "phone" && c.public && c.href);
  const sdk = projects.find((p) => p.id === "sdk-sura");
  return (
    <div className="container-pf py-10 print:p-0">
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4">
        <p className="text-sm text-muted-foreground">Versión web del CV, generada desde el mismo modelo de contenido que el resto del sitio.</p>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonAnchor href={CV_PDF.href} download={CV_PDF.fileName} variant="primary">
            Descargar PDF <span className="font-mono text-xs opacity-75">{CV_PDF.size}</span>
          </ButtonAnchor>
          <PrintButton />
        </div>
      </div>

      <article className="mx-auto max-w-3xl text-[0.9375rem] leading-relaxed print:max-w-none print:text-[10.5pt]">
        <header className="border-b border-border pb-5">
          <h1 className="text-3xl font-semibold text-foreground"><Scramble delay={120}>{profile.name}</Scramble></h1>
          <p className="mt-1 font-medium text-foreground">{profile.headline}</p>
          <p className="mt-1 text-muted-foreground">
            {profile.location}
            {phone ? <> · <a href={phone.href ?? undefined} className="underline underline-offset-2">{phone.label}</a></> : null}
            {email ? <> · <a href={email.href ?? undefined} className="underline underline-offset-2">{email.label}</a></> : null}
          </p>
        </header>

        <section className="mt-6" aria-labelledby="cv-perfil">
          <h2 id="cv-perfil" className="eyebrow text-foreground">Perfil profesional</h2>
          <div className="mt-2 grid gap-2 text-foreground">{profile.summary.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div>
        </section>

        <section className="mt-6" aria-labelledby="cv-exp">
          <h2 id="cv-exp" className="eyebrow text-foreground">Experiencia profesional</h2>
          <div className="mt-3 grid gap-5">
            {experiences.map((e) => (
              <div key={e.id} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="font-semibold text-foreground">{e.company} — {e.context}</h3>
                  <span className="font-mono text-xs text-muted-foreground">{e.period.label}</span>
                </div>
                <p className="italic text-foreground">{e.role}</p>
                <ul className="mt-1 list-disc pl-5 text-foreground">
                  {[...e.responsibilities, ...e.leadership].map((r) => <li key={r}>{r}</li>)}
                </ul>
                <p className="mt-1 text-sm text-muted-foreground">Stack: {e.stack.join(", ")}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 break-inside-avoid" aria-labelledby="cv-comp">
          <h2 id="cv-comp" className="eyebrow text-foreground">Competencias técnicas</h2>
          <dl className="mt-2 grid gap-1 text-foreground">
            {capabilities.map((c) => (
              <div key={c.id} className="grid gap-x-3 sm:grid-cols-[12rem_1fr]">
                <dt className="font-medium">{c.domain}</dt>
                <dd>{c.items.filter((i) => i.evidence !== "demo").map((i) => i.label).join(" · ") || "—"}</dd>
              </div>
            ))}
          </dl>
        </section>

        {sdk ? (
          <section className="mt-6 break-inside-avoid" aria-labelledby="cv-proy">
            <h2 id="cv-proy" className="eyebrow text-foreground">Proyecto relevante</h2>
            <h3 className="mt-2 font-semibold text-foreground">{sdk.name} — {sdk.context}</h3>
            <p className="text-foreground">{sdk.solution} {sdk.outcomes.join(" ")}</p>
          </section>
        ) : null}

        <section className="mt-6 grid gap-6 break-inside-avoid sm:grid-cols-2" aria-label="Formación e idiomas">
          <div>
            <h2 className="eyebrow text-foreground">Educación</h2>
            {profile.education.map((ed) => <p key={ed.degree} className="mt-2 text-foreground">{ed.degree} — {ed.institution} ({ed.status})</p>)}
          </div>
          <div>
            <h2 className="eyebrow text-foreground">Idiomas</h2>
            <p className="mt-2 text-foreground">{profile.languages.map((l) => `${l.name}: ${l.level}`).join(" · ")}</p>
          </div>
        </section>
        <p className="mt-8 text-xs text-muted-foreground">Referencias laborales disponibles a solicitud.</p>
      </article>
    </div>
  );
}
