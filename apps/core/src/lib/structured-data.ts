import { experiences, profile, technologies } from "@portfolio/content";
import { SITE_URL } from "@/config/site";

/** Escapa `<` para que el JSON-LD no pueda cerrar la etiqueta <script> (defensa XSS). */
function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function personJsonLd(): string {
  const current = experiences.find((e) => e.period.end === null && e.evidence === "professional");
  // sameAs sólo admite perfiles de identidad; el enlace de GitHub apunta al repositorio del portafolio.
  const sameAs = profile.contact.filter((c) => c.public && c.href && c.kind === "linkedin").map((c) => c.href);
  const phone = profile.contact.find((c) => c.kind === "phone" && c.public && c.href);
  const person = {
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: profile.name,
    jobTitle: profile.roles.slice(1).join(" / "),
    description: profile.positioning,
    url: SITE_URL,
    email: profile.contact.find((c) => c.kind === "email")?.label,
    ...(phone ? { telephone: phone.label.replace(/\s+/g, "") } : {}),
    address: { "@type": "PostalAddress", addressLocality: "Cúcuta", addressCountry: "CO" },
    alumniOf: profile.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
    worksFor: current ? { "@type": "Organization", name: current.company } : undefined,
    knowsLanguage: ["es", "en"],
    knowsAbout: technologies.filter((t) => t.evidence === "professional").map((t) => t.name),
    ...(sameAs.length ? { sameAs } : {}),
  };
  return safeJson({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfilePage", "@id": `${SITE_URL}/#profile`, url: SITE_URL, name: `${profile.name} — Portafolio`, inLanguage: "es", mainEntity: { "@id": `${SITE_URL}/#person` } },
      person,
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: `${profile.name} — Portafolio`, inLanguage: "es", publisher: { "@id": `${SITE_URL}/#person` } },
    ],
  });
}
