import { profile } from "@portfolio/content";
import { Reveal, Section } from "@/components/ui";

const APPROACH = [
  { title: "Reutilizar antes que repetir", body: "SDKs, librerías internas y componentes compartidos para estandarizar entre aplicaciones." },
  { title: "Estructura antes que volumen", body: "Arquitectura modular y Atomic Design como base de interfaces mantenibles." },
  { title: "Entender el flujo completo", body: "De la interfaz y las reglas de negocio a los servicios, las integraciones y los datos." },
];

export function ExecutiveProfile() {
  return (
    <Section
      id="perfil"
      index="01"
      eyebrow="Perfil ejecutivo"
      title="Frontend como especialidad. El sistema completo como contexto."
      intro={<p>Síntesis extraída de la hoja de vida y la carta de presentación.</p>}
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
