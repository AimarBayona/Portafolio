import type { Metadata } from "next";
import { Scramble } from "@/components/ui/scramble-text";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EVIDENCE_LABEL, labEntries } from "@portfolio/content";
import { FRAME_IDS, FRAME_META, isPortfolioFrameId } from "@portfolio/contracts";
import { FrameHost } from "@/components/lab/FrameHost";
import { FRAME_URLS } from "@/config/site";

export function generateStaticParams() {
  return FRAME_IDS.map((framework) => ({ framework }));
}

export async function generateMetadata({ params }: PageProps<"/lab/[framework]">): Promise<Metadata> {
  const { framework } = await params;
  if (!isPortfolioFrameId(framework)) return {};
  const meta = FRAME_META[framework];
  const lab = labEntries.find((l) => l.frameId === framework);
  return {
    title: `${meta.label} ${meta.version} · ${lab?.title ?? meta.tagline}`,
    description: `Laboratorio ${meta.label}: ${lab?.demonstrates.join(", ")}. Demostración técnica integrada como microfrontend.`,
    alternates: { canonical: `/lab/${framework}` },
  };
}

type Params = PageProps<"/lab/[framework]">["params"];

/**
 * App Shell estático + contenido dependiente de la URL tras <Suspense> (navegación
 * instantánea con cacheComponents). Las cuatro rutas se prerenderizan igualmente.
 */
export default function LabFrameworkPage(props: PageProps<"/lab/[framework]">) {
  return (
    <Suspense fallback={<LabShellFallback />}>
      <LabContent params={props.params} />
    </Suspense>
  );
}

function LabShellFallback() {
  return (
    <div className="container-pf py-10 sm:py-14" aria-busy="true">
      <div className="skeleton h-4 w-48 rounded-sm" />
      <div className="skeleton mt-8 h-10 w-2/3 rounded-md" />
      <div className="skeleton mt-4 h-5 w-1/2 rounded-sm" />
      <div className="skeleton mt-10 h-[60vh] rounded-lg" />
    </div>
  );
}

async function LabContent({ params }: { params: Params }) {
  const { framework } = await params;
  if (!isPortfolioFrameId(framework)) notFound();
  const meta = FRAME_META[framework];
  const lab = labEntries.find((l) => l.frameId === framework)!;
  const relation = lab.careerRelation.evidence === "not-documented" ? "Sin experiencia profesional documentada" : EVIDENCE_LABEL[lab.careerRelation.evidence];

  return (
    <div className="container-pf py-10 sm:py-14">
      <nav aria-label="Ruta de navegación" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href="/" className="hover:text-foreground">Inicio</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href="/lab" className="hover:text-foreground">Laboratorio</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">{meta.label}</li>
        </ol>
      </nav>

      <header className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--brand-${framework})` }} />
            {meta.label} {meta.version} · Demostración técnica
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]"><Scramble delay={120}>{lab.title}</Scramble></h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{lab.focus}</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4 text-sm lg:col-span-5">
          <p className="eyebrow">Relación con la trayectoria</p>
          <p className="mt-1.5 font-medium text-foreground">{relation}</p>
          <p className="mt-1 text-muted-foreground">{lab.careerRelation.note}</p>
        </div>
      </header>

      <nav aria-label="Cambiar de laboratorio" className="mt-8 overflow-x-auto">
        <ul className="flex min-w-max gap-1 border-b border-border">
          {FRAME_IDS.map((id) => {
            const active = id === framework;
            return (
              <li key={id}>
                <Link
                  href={`/lab/${id}`}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex min-h-11 items-center gap-2 px-4 text-sm transition-colors ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: `var(--brand-${id})` }} />
                  {FRAME_META[id].label}
                  {active ? <span aria-hidden="true" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-foreground" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6">
        <FrameHost key={framework} frameId={framework} src={FRAME_URLS[framework]} />
      </div>
    </div>
  );
}
