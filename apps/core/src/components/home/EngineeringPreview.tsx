import Link from "next/link";
import { Arrow, Reveal, Section } from "@/components/ui";

const DOMAINS = [
  { href: "/engineering/frontend", index: "01", name: "Frontend", line: "Tokens, componentes, contratos y aplicaciones: el frontend como sistema.", tech: "React · Next.js · TypeScript · Angular" },
  { href: "/engineering/backend", index: "02", name: "Backend", line: "El recorrido de una petición, explorable capa a capa.", tech: "Spring Boot · Node.js · REST · Service Bus" },
  { href: "/engineering/data", index: "03", name: "Datos", line: "Oracle y PL/SQL en profundidad, MongoDB y criterios de diseño.", tech: "Oracle · PL/SQL · MongoDB · Prisma" },
];

/** Puerta a los tres dominios de ingeniería: el detalle vive en /engineering/*. */
export function EngineeringPreview() {
  return (
    <Section
      id="ingenieria"
      index="05"
      eyebrow="Dominios de ingeniería"
      title="De la interfaz a los datos."
      intro={<p>Especialización en frontend con participación práctica en servicios, integración y datos. Cada dominio explica cómo se relaciona con los demás.</p>}
    >
      <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
        {DOMAINS.map((d, i) => (
          <Reveal as="li" key={d.href} delay={i * 60} className="bg-surface">
            <Link href={d.href} className="group/e flex h-full flex-col gap-8 p-6 transition-colors duration-200 hover:bg-surface-2">
              <span className="flex items-center justify-between">
                <span className="font-mono text-xs text-subtle-foreground">{d.index}</span>
                <span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-border transition-[transform,background-color,color,border-color] duration-300 ease-emphasized group-hover/e:-rotate-45 group-hover/e:border-foreground group-hover/e:bg-surface-inverse group-hover/e:text-inverse-foreground">
                  <Arrow className="size-3.5" />
                </span>
              </span>
              <span>
                <span className="block font-display text-4xl italic leading-none text-foreground">{d.name}</span>
                <span className="mt-3 block text-sm leading-relaxed text-muted-foreground">{d.line}</span>
              </span>
              <span className="mt-auto font-mono text-[0.6875rem] text-muted-foreground">{d.tech}</span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
