"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { profile } from "@portfolio/content";
import { useEffect, useId, useRef, useState } from "react";
import { CV_PDF, matchNav, NAV_ITEMS, NAV_SECONDARY, type NavItem } from "@/config/site";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { FRAME_META } from "@portfolio/contracts";
import { AvatarLightbox } from "./AvatarLightbox";
import { LabsMenu, LAB_HREFS, LAB_IDS } from "./LabsMenu";

/** Anclas de la portada que tienen entrada de navegación. */
const SPY_IDS = [...NAV_ITEMS, ...NAV_SECONDARY].filter((i) => i.href.startsWith("/#")).map((i) => i.href.slice(2));

/**
 * Scrollspy: la sección anclada que ocupa la franja central del viewport. Un solo
 * IntersectionObserver (sin listener de scroll); sólo en la portada.
 */
export function useScrollSpy(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const els = SPY_IDS.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setActive(SPY_IDS.find((id) => visible.has(id)) ?? null);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      setActive(null);
    };
  }, [enabled]);
  return enabled ? active : null;
}

/** Estado activo de una entrada: ruta más específica o ancla vigilada por scrollspy. */
export function useNavState() {
  const pathname = usePathname();
  const spied = useScrollSpy(pathname === "/");
  const routeMatch = matchNav(pathname, [...NAV_ITEMS, ...NAV_SECONDARY]);
  const isActive = (item: NavItem) => (item.href.startsWith("/#") ? pathname === "/" && spied === item.href.slice(2) : routeMatch === item.href);
  return { pathname, isActive };
}

/**
 * Cabecera común a todas las estrategias de composición. Qué partes se ven lo decide el CSS
 * según `html[data-layout]` (globals.css, «Shell»): barra institucional en Corporate,
 * cápsula en Bento, índice desplegable en Minimal, oculta en Workspace (≥ lg) e Immersive.
 */
export function SiteHeader() {
  const { pathname, isActive } = useNavState();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const email = profile.contact.find((c) => c.kind === "email" && c.href);
  const phone = profile.contact.find((c) => c.kind === "phone" && c.public && c.href);

  // Cerrar el menú al cambiar de ruta (ajuste de estado durante el render, sin efecto).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Sombra de cabecera: un único sentinel observado, sin listener de scroll.
  useEffect(() => {
    const sentinel = document.getElementById("top-sentinel");
    if (!sentinel) return;
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  // Menú: Escape cierra y devuelve el foco; el foco entra en el panel al abrir.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      data-component="SiteHeader · components/layout/SiteHeader.tsx"
      data-scrolled={scrolled || open ? "" : undefined}
      className="site-header no-print sticky top-0 z-[var(--z-sticky)] border-b transition-[background-color,border-color,box-shadow] duration-200"
    >
      {/* Barra institucional: sólo en Classic Corporate. */}
      <div className="header-utility border-b border-border bg-surface-inverse text-inverse-foreground">
        <div className="container-pf flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-1 text-xs">
          <p className="opacity-80">
            {profile.roles[0]} · {profile.location}
          </p>
          <ul className="flex flex-wrap items-center gap-x-5">
            {email ? (
              <li>
                <a href={email.href!} className="underline-offset-4 hover:underline">{email.label}</a>
              </li>
            ) : null}
            {phone ? (
              <li className="hidden sm:block">
                <a href={phone.href!} className="underline-offset-4 hover:underline">{phone.label}</a>
              </li>
            ) : null}
            <li>
              <a href={CV_PDF.href} download={CV_PDF.fileName} className="font-medium underline-offset-4 hover:underline">
                Descargar CV
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="site-header-inner container-pf flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* La foto es un control propio (ampliar); el enlace a inicio es el nombre visible (WCAG 2.5.3). */}
          <AvatarLightbox name="Aimar Bayona" />
          <Link href="/" className="rounded-sm text-sm font-semibold tracking-tight text-foreground">
            Aimar Bayona
          </Link>
        </div>

        <nav aria-label="Principal" className="nav-desktop">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              // Los laboratorios se agrupan en un único desplegable, en la posición del primero.
              if (LAB_HREFS.includes(item.href)) {
                return item.href === NAV_ITEMS.find((i) => LAB_HREFS.includes(i.href))?.href ? (
                  <li key="labs">
                    <LabsMenu pathname={pathname} />
                  </li>
                ) : null;
              }
              const active = isActive(item);
              const isAnchor = item.href.startsWith("/#");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? (isAnchor ? "location" : "page") : undefined}
                    className={`nav-link group/nav relative inline-flex min-h-10 items-center rounded-full px-2.5 text-sm xl:px-3 transition-colors duration-200 ${
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                    {/* Indicador activo: una línea que crece desde el centro (sólo transform). */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3 bottom-1 h-px origin-center bg-primary-ink transition-transform duration-300 ease-emphasized ${
                        active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-50"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/responsive"
            aria-label="Responsive Lab: el sitio en cada dispositivo"
            data-tip="Responsive Lab"
            aria-current={pathname === "/responsive" ? "page" : undefined}
            className="hidden size-11 place-items-center rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground sm:grid"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="5" width="13" height="9" rx="1.2" />
              <path d="M6 18h6M9 14v4" />
              <rect x="17" y="9" width="4.5" height="10" rx="1" />
            </svg>
          </Link>
          <Link
            href="/settings"
            aria-label="Configuración de la experiencia"
            data-tip="Configuración · 9 diseños"
            data-tip-align="end"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className="grid size-11 place-items-center rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </svg>
          </Link>
          <ThemeSwitcher />
          <Link
            href="/cv"
            className="header-cta hidden min-h-10 items-center rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground transition-opacity hover:opacity-90 md:inline-flex"
          >
            CV
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle size-11 place-items-center gap-2 rounded-full border border-border"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            data-tip={open ? "Cerrar menú" : "Menú"}
            data-tip-align="end"
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              <path className={`origin-center transition-transform duration-200 ${open ? "translate-y-[5px] rotate-45" : ""}`} d="M4 7h16" />
              <path className={`origin-center transition-transform duration-200 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} d="M4 17h16" />
            </svg>
            <span aria-hidden="true" className="nav-toggle-label text-sm">Índice</span>
          </button>
        </div>
      </div>

      <div id={menuId} ref={panelRef} hidden={!open} className="nav-panel border-t border-border bg-background">
        <nav aria-label="Principal (menú)" className="container-pf grid gap-6 py-4 md:grid-cols-2">
          {[
            { title: "Principal", items: NAV_ITEMS.filter((i) => !LAB_HREFS.includes(i.href)) },
            {
              title: "Laboratorios",
              items: [...LAB_IDS.map((lab) => ({ href: `/lab/${lab}`, label: `${FRAME_META[lab].label} ${FRAME_META[lab].version}`, hint: FRAME_META[lab].tagline })), NAV_ITEMS.find((i) => i.href === "/lab")!],
            },
            { title: "Más", items: NAV_SECONDARY },
          ].map((group, g, groups) => (
            <div key={group.title}>
              <p className="eyebrow px-3 pb-2">{group.title}</p>
              <ul className="grid gap-1">
                {group.items.map((item, i) => {
                  const active = isActive(item);
                  const n = groups.slice(0, g).reduce((sum, x) => sum + x.items.length, 0) + i + 1;
                  return (
                    <li key={item.href} className="pf-enter" style={{ animationDelay: `${n * 25}ms` }}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-12 items-center justify-between gap-4 rounded-md px-3 text-base ${active ? "bg-surface-2 font-medium" : "text-foreground hover:bg-surface-2"}`}
                      >
                        <span>
                          {item.label}
                          {item.hint ? <span className="nav-panel-hint block text-xs text-muted-foreground">{item.hint}</span> : null}
                        </span>
                        <span aria-hidden="true" className="font-mono text-xs text-subtle-foreground">{String(n).padStart(2, "0")}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </header>
  );
}
