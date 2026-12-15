"use client";

import Link from "next/link";
import { profile } from "@portfolio/content";
import { FRAME_META } from "@portfolio/contracts";
import { CV_PDF, NAV_ITEMS, NAV_SECONDARY, type NavItem } from "@/config/site";
import { LAYOUT_BY_ID } from "@/config/layouts";
import { useSettings } from "@/components/settings/SettingsProvider";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { useNavState } from "./SiteHeader";

const byHref = (href: string) => [...NAV_ITEMS, ...NAV_SECONDARY].find((i) => i.href === href)!;

/** Navegación jerárquica de Sidebar Workspace: misma fuente (config/site.ts), agrupada por intención. */
const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Evidencia", items: [byHref("/projects"), byHref("/#experiencia"), byHref("/cv")] },
  { title: "Especialización", items: [byHref("/lab/react"), byHref("/lab/angular")] },
  {
    title: "Laboratorio",
    items: [
      byHref("/lab"),
      { href: "/lab/vue", label: `${FRAME_META.vue.label} ${FRAME_META.vue.version}` },
      { href: "/lab/svelte", label: `${FRAME_META.svelte.label} ${FRAME_META.svelte.version}` },
      byHref("/cockpit"),
    ],
  },
  { title: "Ingeniería", items: [byHref("/engineering"), byHref("/architecture"), byHref("/design-system"), byHref("/ai-workflow"), byHref("/responsive")] },
  { title: "Sistema", items: [byHref("/settings"), byHref("/#contacto")] },
];

const initials = (label: string) => label.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/**
 * Barra lateral persistente (sólo `data-layout="workspace"`, ≥ lg). Plegable a un raíl de
 * iniciales; la preferencia (`sidebar`) se guarda con el resto de la configuración.
 */
export function SiteSidebar() {
  const { isActive } = useNavState();
  const { settings, set } = useSettings();
  const collapsed = settings.sidebar === "collapsed";
  return (
    <aside className="shell-sidebar no-print" aria-label="Navegación lateral" data-component="SiteSidebar · components/layout/ShellNavigation.tsx">
      {/* Split Profile: la identidad ocupa la cabecera de la columna (oculta en las demás estrategias). */}
      <div className="sidebar-profile gap-3 px-2 pb-6">
        <Link href="/" className="rounded-sm text-3xl font-semibold leading-tight tracking-tight text-foreground">
          {profile.name}
        </Link>
        <p className="text-base font-medium text-foreground">{profile.headline}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{profile.positioning}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {profile.contact
            .filter((c) => c.public && c.href && (c.kind === "email" || c.kind === "linkedin" || c.kind === "github"))
            .map((c) => (
              <li key={c.kind}>
                <a href={c.href!} className="link-draw text-foreground">
                  {c.kind === "email" ? "Correo" : c.label}
                </a>
              </li>
            ))}
        </ul>
      </div>
      <div className="sidebar-brand flex items-center justify-between gap-2 border-b border-border px-3 py-3">
        <Link href="/" className="sidebar-label min-w-0 truncate rounded-sm text-sm font-semibold text-foreground">
          Aimar Bayona
        </Link>
        <button
          type="button"
          onClick={() => set("sidebar", collapsed ? "fixed" : "collapsed")}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expandir barra lateral" : "Plegar barra lateral"}
          data-tip={collapsed ? "Expandir" : "Plegar"}
          className="sidebar-toggle grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 transition-transform ${collapsed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
      </div>
      <nav aria-label="Principal (lateral)" className="flex-1 overflow-y-auto px-2 py-3">
        {GROUPS.map((group) => (
          <div key={group.title} className="mb-4">
            <p className="sidebar-label eyebrow px-2 pb-1.5 !text-[0.625rem]">{group.title}</p>
            <ul className="grid gap-0.5">
              {group.items.map((item) => {
                const active = isActive(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors ${
                        active ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                      }`}
                    >
                      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-sm border border-current/20 font-mono text-[0.625rem]">
                        {initials(item.label)}
                      </span>
                      <span className="sidebar-label truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2 border-t border-border p-3">
        <ThemeSwitcher />
        <a href={CV_PDF.href} download={CV_PDF.fileName} className="sidebar-label inline-flex min-h-10 flex-1 items-center justify-center rounded-full bg-surface-inverse px-3 text-sm font-medium text-inverse-foreground hover:opacity-90">
          CV (PDF)
        </a>
      </div>
    </aside>
  );
}

/** Descripción de cada zona del sitio para el panel contextual (la primera coincidencia gana). */
const CONTEXT: { match: (p: string) => boolean; title: string; body: string; links: NavItem[] }[] = [
  { match: (p) => p === "/", title: "Portada", body: "Resumen: identidad, trayectoria, proyectos y acceso a los laboratorios. La profundidad está en las rutas propias.", links: [byHref("/projects"), byHref("/lab/react")] },
  { match: (p) => p.startsWith("/projects"), title: "Proyectos", body: "Cada ficha separa lo documentado en el CV de lo que no consta. El ecosistema de este portafolio figura como proyecto demostrativo.", links: [byHref("/architecture"), byHref("/#experiencia")] },
  { match: (p) => p.startsWith("/lab/react"), title: "React", body: "Microfrontend React 19 cargado en un iframe. Cada demostración tiene vista previa, inspector e implementación real.", links: [byHref("/lab"), byHref("/lab/angular")] },
  { match: (p) => p.startsWith("/lab/angular"), title: "Angular", body: "Microfrontend Angular 22 (zoneless, standalone) con Bootstrap sobre los mismos tokens.", links: [byHref("/lab"), byHref("/lab/react")] },
  { match: (p) => p.startsWith("/lab/integration"), title: "Angular ↔ React", body: "Las dos aplicaciones editan el mismo registro a través del host: validación de contrato, revisiones, conflictos y enlace cortado.", links: [byHref("/lab/angular"), byHref("/lab/react")] },
  { match: (p) => p.startsWith("/lab/monitor"), title: "Monitor", body: "Handshake, mensajes, contratos y métricas del host y los cuatro microfrontends, medidos en este navegador.", links: [byHref("/lab"), byHref("/architecture")] },
  { match: (p) => p.startsWith("/lab"), title: "Laboratorio", body: "Cuatro aplicaciones independientes, con su propio build, integradas por un contrato postMessage tipado.", links: [byHref("/architecture"), byHref("/cockpit")] },
  { match: (p) => p.startsWith("/cockpit"), title: "Cockpit", body: "Caso real documentado: cómo se integran consola, BFF, microservicio, Oracle, MongoDB e IA en el trabajo diario.", links: [byHref("/ai-workflow"), byHref("/engineering")] },
  { match: (p) => p.startsWith("/settings"), title: "Configuración", body: "Las preferencias son atributos data-* en <html>; el subconjunto visual viaja a los microfrontends en THEME. La vista previa muestra claro y oscuro a la vez.", links: [byHref("/responsive"), byHref("/design-system")] },
  { match: (p) => p.startsWith("/responsive"), title: "Responsive Lab", body: "El sitio real con el viewport exacto de cada dispositivo, sin capturas: rota, redimensiona y observa el reflujo.", links: [byHref("/settings"), byHref("/design-system")] },
  { match: () => true, title: "Ingeniería", body: "Decisiones, diagramas y criterios con su nivel de evidencia.", links: [byHref("/architecture"), byHref("/projects")] },
];

/**
 * Panel auxiliar contextual (Sidebar Workspace, ≥ xl, `aux=on`): qué es la ruta actual,
 * a dónde seguir, contacto y la composición activa. Ningún dato nuevo: todo sale de
 * config/site.ts, packages/content y la configuración.
 */
export function ContextPanel() {
  const { pathname } = useNavState();
  const { settings } = useSettings();
  const ctx = CONTEXT.find((c) => c.match(pathname))!;
  const email = profile.contact.find((c) => c.kind === "email" && c.href);
  return (
    <aside className="shell-aux no-print" aria-label="Panel contextual" data-component="ContextPanel · components/layout/ShellNavigation.tsx">
      <div className="grid gap-6 p-5">
        <section>
          <p className="eyebrow">Estás en</p>
          <h2 className="mt-2 font-semibold text-foreground">{ctx.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{ctx.body}</p>
          <ul className="mt-3 grid gap-1 text-sm">
            {ctx.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="link-draw text-foreground">
                  {l.label} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="border-t border-border pt-5">
          <p className="eyebrow">Perfil</p>
          <p className="mt-2 text-sm font-medium text-foreground">{profile.name}</p>
          <p className="text-sm text-muted-foreground">{profile.headline}</p>
          {email ? (
            <a href={email.href!} className="mt-2 block truncate text-sm text-foreground underline decoration-border-strong underline-offset-4">
              {email.label}
            </a>
          ) : null}
        </section>
        <section className="border-t border-border pt-5">
          <p className="eyebrow">Composición activa</p>
          <p className="mt-2 text-sm text-foreground">{LAYOUT_BY_ID[settings.layout].label}</p>
          <p className="text-xs text-muted-foreground">Densidad {settings.density} · radios {settings.radius}</p>
          <Link href="/settings" className="mt-2 inline-block text-sm text-foreground underline decoration-border-strong underline-offset-4">
            Cambiar
          </Link>
        </section>
      </div>
    </aside>
  );
}

/**
 * Navegación flotante de Immersive: cápsula inferior con los destinos principales. Sustituye
 * a la cabecera para que cada capítulo ocupe la pantalla completa.
 */
export function FloatingNav() {
  const { isActive } = useNavState();
  return (
    <nav aria-label="Principal (flotante)" className="shell-floating no-print" data-component="FloatingNav · components/layout/ShellNavigation.tsx">
      <Link href="/" data-tip="Inicio" data-tip-pos="top" className="hidden rounded-full px-3 text-sm font-semibold text-foreground sm:inline-flex sm:min-h-10 sm:items-center">
        AB
      </Link>
      <ul className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3 text-sm transition-colors ${
                  active ? "bg-surface-inverse text-inverse-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/settings" aria-label="Configuración" data-tip="Configuración" data-tip-pos="top" data-tip-align="end" className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round">
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="17" r="2" />
        </svg>
      </Link>
    </nav>
  );
}
