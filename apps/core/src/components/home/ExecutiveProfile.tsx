import Link from "next/link";
import { profile } from "@portfolio/content";
import { Reveal, Section } from "@/components/ui";

/** Tres prácticas del rol actual, tal como las describe el CV, con dónde comprobarlas aquí. */
const APPROACH = [
  { title: "SDKs y librerías internas", body: "Componentes, funcionalidades y procesos compartidos entre varias aplicaciones, en lugar de reimplementarlos en cada una.", href: "/projects/sdk-sura", link: "Ficha del proyecto" },
  { title: "Arquitectura modular y Atomic Design", body: "Base de las aplicaciones React, Next.js y TypeScript del rol actual. El laboratorio React muestra los mismos patrones con código ejecutable.", href: "/lab/react", link: "Laboratorio React" },
  { title: "Del formulario al core", body: "Form.io y Prismic en la interfaz; Spring Boot, Oracle/PL-SQL, MongoDB y Service Bus detrás.", href: "/engineering/backend", link: "Recorrido de una petición" },
];

export function ExecutiveProfile() {
  return (
    <Section
      id="perfil"
      index="01"
      eyebrow="Perfil"
      title="React y TypeScript como especialidad; servicios, integraciones y datos como contexto de trabajo."
      intro={<p>Resumen del CV y la carta de presentación.</p>}
    >
      <div className="grid gap-10">
        <Reveal className="grid gap-4 text-lg leading-relaxed text-foreground">
          {profile.summary.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </Reveal>

        <Reveal className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          {APPROACH.map((item, i) => (
            <div key={item.title} className="bg-surface p-5">
              <span className="font-mono text-xs text-subtle-foreground">0{i + 1}</span>
              <h3 className="mt-2 font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              <Link href={item.href} className="link-draw mt-3 inline-block text-sm text-foreground">
                {item.link} <span aria-hidden="true">→</span>
              </Link>
            </div>
          ))}
        </Reveal>

        <Reveal className="grid gap-6 sm:grid-cols-3">
          <div>
            <p className="eyebrow">Fortaleza principal</p>
            <p className="mt-2 text-foreground">{profile.strengths.primary.join(" · ")}</p>
          </div>
          <div>
            <p className="eyebrow">Capacidad complementaria</p>
            <p className="mt-2 text-foreground">{profile.strengths.complementary.join(" · ")}</p>
          </div>
          <div>
            <p className="eyebrow">Formación e idiomas</p>
            <p className="mt-2 text-foreground">
              {profile.education[0]?.degree} — {profile.education[0]?.institution}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{profile.languages.map((l) => `${l.name}: ${l.level.toLowerCase()}`).join(" · ")}</p>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
