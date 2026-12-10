import Link from "next/link";
import { profile } from "@portfolio/content";
import { FRAME_IDS, FRAME_META } from "@portfolio/contracts";

export function SiteFooter() {
  const email = profile.contact.find((c) => c.kind === "email");
  return (
    <footer className="no-print border-t border-border">
      <div className="container-pf grid gap-10 py-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-sm font-semibold text-foreground">{profile.name}</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">{profile.headline} · {profile.location}</p>
          {email?.href ? (
            <a href={email.href} className="mt-4 inline-block text-sm text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground">
              {email.label}
            </a>
          ) : null}
        </div>
        <nav aria-label="Laboratorio" className="md:col-span-3">
          <p className="eyebrow">Laboratorio</p>
          <ul className="mt-3 grid gap-2 text-sm">
            {FRAME_IDS.map((id) => (
              <li key={id}>
                <Link href={`/lab/${id}`} className="text-muted-foreground hover:text-foreground">
                  {FRAME_META[id].label} {FRAME_META[id].version}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Recursos" className="md:col-span-4">
          <p className="eyebrow">Recursos</p>
          <ul className="mt-3 grid gap-2 text-sm">
            <li><Link href="/projects" className="text-muted-foreground hover:text-foreground">Proyectos</Link></li>
            <li><Link href="/engineering/frontend" className="text-muted-foreground hover:text-foreground">Frontend Engineering</Link></li>
            <li><Link href="/engineering/backend" className="text-muted-foreground hover:text-foreground">Backend Engineering</Link></li>
            <li><Link href="/engineering/data" className="text-muted-foreground hover:text-foreground">Database Engineering</Link></li>
            <li><Link href="/architecture" className="text-muted-foreground hover:text-foreground">Arquitectura y ADRs</Link></li>
            <li><Link href="/responsive" className="text-muted-foreground hover:text-foreground">Responsive Lab</Link></li>
            <li><Link href="/cv" className="text-muted-foreground hover:text-foreground">CV imprimible</Link></li>
          </ul>
        </nav>
      </div>
      <div className="container-pf flex flex-col gap-2 border-t border-border py-6 text-xs text-subtle-foreground sm:flex-row sm:justify-between">
        <p>Contenido profesional basado exclusivamente en el CV y la carta de presentación.</p>
        <p className="font-mono">Next.js · React · Angular · Vue · Svelte</p>
      </div>
    </footer>
  );
}
