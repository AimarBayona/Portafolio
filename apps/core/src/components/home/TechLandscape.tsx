import { technologies, type TechCategory } from "@portfolio/content";
import { EvidenceBadge, Reveal, Section } from "@/components/ui";

const ORDER: TechCategory[] = [
  "Lenguajes",
  "Frameworks y librerías",
  "Plataformas de contenido y formularios",
  "Arquitectura",
  "Bases de datos",
  "Integración",
  "Herramientas y entrega",
  "Testing y APIs",
  "Metodologías",
];

export function TechLandscape() {
  const groups = ORDER.map((category) => ({ category, items: technologies.filter((t) => t.category === category) })).filter((g) => g.items.length);
  const counts = {
    professional: technologies.filter((t) => t.evidence === "professional").length,
    total: technologies.length,
  };

  return (
    <Section
      id="tecnologias"
      index="03"
      eyebrow="Technology landscape"
      title="Ecosistema tecnológico por función."
      intro={
        <p>
          {counts.professional} de {counts.total} tecnologías tienen uso descrito en un rol profesional. Cloud, infraestructura y observabilidad no aparecen
          en la documentación y por eso no se listan.
        </p>
      }
    >
      <Reveal className="overflow-hidden rounded-lg border border-border">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Tecnologías agrupadas por categoría y nivel de evidencia</caption>
          <thead className="hidden bg-surface-2 sm:table-header-group">
            <tr>
              <th scope="col" className="w-1/3 px-5 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Categoría</th>
              <th scope="col" className="px-5 py-3 font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">Tecnologías</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <tr key={group.category} className="block border-t border-border first:border-t-0 sm:table-row sm:first:border-t">
                <th scope="row" className="block px-5 pt-4 align-top font-medium text-foreground sm:table-cell sm:py-4">
                  {group.category}
                </th>
                <td className="block px-5 pb-4 pt-2 sm:table-cell sm:py-4">
                  <ul className="flex flex-wrap gap-2">
                    {group.items.map((t) => (
                      <li key={t.name} className="inline-flex items-center gap-2 rounded-md border border-border bg-surface py-1 pl-2.5 pr-1.5">
                        <span className="text-foreground">{t.name}</span>
                        <EvidenceBadge level={t.evidence} />
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Reveal>
    </Section>
  );
}
