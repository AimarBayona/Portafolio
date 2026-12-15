import type { Metadata } from "next";
import Link from "next/link";
import { dataTechnologies, dataTradeOffs, documentSnippets, type DataTechnology } from "@portfolio/content";
import { ScopeNote, TradeOffs } from "@/components/engineering/TradeOffs";
import { Arrow, ButtonLink, EvidenceBadge } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Ingeniería de datos",
  description: "Índice de datos: Oracle con SQL y PL/SQL, MongoDB con Mongoose, MySQL con Prisma, y los criterios para elegir entre relacional y documental.",
  alternates: { canonical: "/engineering/data" },
};

const KINDS: DataTechnology["kind"][] = ["Relacional", "Lenguaje", "Documental", "ORM / ODM"];

const GUIDES = [
  {
    href: "/engineering/oracle",
    eyebrow: "Relacional · Oracle Database",
    title: "Oracle, SQL y PL/SQL",
    body: "Paquetes, concurrencia, operaciones por lotes, errores por fila, consultas analíticas y la frontera con el servicio Java.",
    tags: ["PL/SQL", "BULK COLLECT", "MERGE", "REF CURSOR"],
  },
  {
    href: "/engineering/mongodb",
    eyebrow: "Documental · MongoDB",
    title: "MongoDB y Mongoose",
    body: "Modelado por patrón de acceso, embeber o referenciar, índices compuestos, TTL, agregaciones y el caso real de la consola del Cockpit.",
    tags: ["Modelado", "Índices ESR", "Aggregation", "Mongoose"],
  },
];

export default function DataPage() {
  const prisma = documentSnippets.find((s) => s.id === "prisma-schema");
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { label: "Datos" }]}
        eyebrow="03 · Ingeniería de datos"
        title={
          <>
            Cada dato en el motor <em className="font-display font-normal italic text-primary-ink">que mejor lo sirve.</em>
          </>
        }
        intro={<p>Oracle con SQL y PL/SQL en el sector asegurador; MySQL y MongoDB con Prisma y Mongoose en aplicaciones full stack.</p>}
      />
      <div className="mt-10">
        <ScopeNote documented="consultas, lógica y mantenimiento de información en Oracle mediante SQL y PL/SQL, y trabajo con MongoDB (SURA México); integración de bases relacionales y no relacionales mediante Prisma y Mongoose (Fundación Progresar). El CV no detalla procedimientos ni esquemas concretos." />
      </div>

      <div className="mt-14 grid gap-16">
        <Chapter id="guias" index="01" title="Guías por motor">
          <ul className="grid gap-4 md:grid-cols-2">
            {GUIDES.map((g) => (
              <li key={g.href}>
                <Link href={g.href} className="group grid h-full gap-3 rounded-lg border border-border bg-surface p-6 transition-colors hover:border-border-strong">
                  <span className="eyebrow">{g.eyebrow}</span>
                  <span className="flex items-center justify-between gap-3 text-2xl font-semibold text-foreground">
                    {g.title}
                    <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                  </span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{g.body}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {g.tags.map((t) => (
                      <span key={t} className="rounded-full border border-border px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {t}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Chapter>

        <Chapter id="tecnologias" index="02" title="Tecnologías y uso documentado">
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {KINDS.map((kind) => (
              <div key={kind} className="bg-surface p-5">
                <p className="eyebrow">{kind}</p>
                <ul className="mt-3 grid gap-3">
                  {dataTechnologies
                    .filter((t) => t.kind === kind)
                    .map((t) => (
                      <li key={t.name}>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{t.name}</span>
                          <EvidenceBadge level={t.evidence} />
                        </span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{t.usage}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </Chapter>

        {prisma ? (
          <Chapter id="prisma" index="03" title="MySQL con Prisma">
            <CodeBlock snippet={prisma} />
          </Chapter>
        ) : null}

        <Chapter id="criterios" index="04" title="Criterios de diseño">
          <TradeOffs items={dataTradeOffs} />
        </Chapter>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/engineering/oracle">
            Oracle <Arrow />
          </ButtonLink>
          <ButtonLink href="/engineering/mongodb" variant="outline">
            MongoDB
          </ButtonLink>
          <ButtonLink href="/engineering/backend" variant="outline">
            ← Backend
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
