import type { Metadata } from "next";
import Link from "next/link";
import { CASE_LAYERS, dataTechnologies, dataTradeOffs, documentSnippets, mongoDesignRules, mongoSnippets } from "@portfolio/content";
import { ScopeNote, TradeOffs } from "@/components/engineering/TradeOffs";
import { Arrow, ButtonLink, EvidenceBadge } from "@/components/ui";
import { CodeBlock } from "@/components/ui/code-block";
import { Chapter, PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "MongoDB · modelado documental",
  description: "MongoDB y Mongoose: modelado por patrón de acceso, embeber frente a referenciar, índices compuestos, TTL, agregaciones y validación, con el caso real de la consola del Cockpit.",
  alternates: { canonical: "/engineering/mongodb" },
};

export default function MongoPage() {
  const techs = dataTechnologies.filter((t) => ["MongoDB", "Mongoose"].includes(t.name));
  const mongoose = documentSnippets.find((s) => s.id === "mongoose-audit");
  const caseLayer = CASE_LAYERS.find((l) => l.id === "mongo");
  const tradeOff = dataTradeOffs.find((t) => t.question.includes("documental"));

  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/engineering", label: "Ingeniería" }, { href: "/engineering/data", label: "Datos" }, { label: "MongoDB" }]}
        eyebrow="Datos · MongoDB"
        title={
          <>
            Documentos que siguen <em className="font-display font-normal italic text-primary-ink">a la forma en que se leen.</em>
          </>
        }
        intro={<p>MongoDB en el sector asegurador y, con Mongoose, en un backend Node.js/Express. Esquema flexible, pero con contrato: modelado, índices y validación.</p>}
      />
      <div className="mt-10">
        <ScopeNote documented="trabajo con MongoDB (SURA México) y uso de Mongoose como ODM en el backend Node.js/Express (Fundación Progresar). El CV no detalla colecciones ni esquemas: los fragmentos son ilustrativos." />
      </div>

      <div className="mt-14 grid gap-16">
        <Chapter id="uso" index="01" title="Uso documentado">
          <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {techs.map((t) => (
              <li key={t.name} className="bg-surface p-5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-semibold text-foreground">{t.name}</span>
                  <EvidenceBadge level={t.evidence} />
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{t.usage}</span>
              </li>
            ))}
          </ul>
        </Chapter>

        {caseLayer ? (
          <Chapter id="caso" index="02" title="Caso real: la memoria de la consola">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="leading-relaxed text-foreground">{caseLayer.role}</p>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Decisión.</span> {caseLayer.decision}
                </p>
                <p className="mt-4 text-sm text-muted-foreground">
                  Caso completo, anonimizado, en el <Link href="/cockpit#datos" className="text-foreground underline decoration-border-strong underline-offset-4">Cockpit</Link>.
                </p>
              </div>
              <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border lg:col-span-7">
                {caseLayer.responsibilities.map((r) => (
                  <li key={r} className="bg-surface px-4 py-3 text-sm text-foreground">
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </Chapter>
        ) : null}

        <Chapter id="modelado" index="03" title="Reglas de modelado">
          <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 xl:grid-cols-3">
            {mongoDesignRules.map((r) => (
              <div key={r.rule} className="bg-surface p-5">
                <dt className="font-semibold text-foreground">{r.rule}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.why}</dd>
              </div>
            ))}
          </dl>
        </Chapter>

        <Chapter id="consultas" index="04" title="Documentos, índices y agregación">
          <div className="grid gap-4">
            {mongoSnippets.map((s) => (
              <CodeBlock key={s.id} snippet={s} />
            ))}
          </div>
        </Chapter>

        {mongoose ? (
          <Chapter id="mongoose" index="05" title="Mongoose en el servicio">
            <CodeBlock snippet={mongoose} />
          </Chapter>
        ) : null}

        {tradeOff ? (
          <Chapter id="criterios" index="06" title="¿Relacional o documental?">
            <TradeOffs items={[tradeOff]} />
          </Chapter>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/engineering/oracle" variant="outline">
            ← Oracle
          </ButtonLink>
          <ButtonLink href="/engineering/data" variant="outline">
            Datos
          </ButtonLink>
          <ButtonLink href="/cockpit">
            Caso real en el Cockpit <Arrow />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
