"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { NAV_ITEMS, NAV_SECONDARY, type NavItem } from "@/config/site";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { AvatarLightbox } from "./AvatarLightbox";

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function isActive(pathname: string, item: NavItem, spied: string | null) {
  if (item.href.startsWith("/#")) return pathname === "/" && spied === item.href.slice(2);
  return under(pathname, item.href) || (item.also ?? []).some((h) => under(pathname, h));
}

/** Anclas de la portada que tienen entrada de navegación. */
const SPY_IDS = NAV_ITEMS.filter((i) => i.href.startsWith("/#")).map((i) => i.href.slice(2));

/**
 * Scrollspy: la sección anclada que ocupa la franja central del viewport. Un solo
 * IntersectionObserver (sin listener de scroll); sólo en la portada.
 */
function useScrollSpy(enabled: boolean) {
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

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const spied = useScrollSpy(pathname === "/");
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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

  // Menú móvil: Escape cierra y devuelve el foco; el foco entra en el panel al abrir.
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
      className={`no-print sticky top-0 z-[var(--z-sticky)] border-b transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled || open ? "border-border bg-background/90 shadow-sm backdrop-blur-md" : "border-transparent bg-background"
      }`}
    >
      {/* La cabecera se compacta al desplazarse: más contenido visible, misma jerarquía. */}
      <div className={`container-pf flex items-center justify-between gap-4 transition-[height] duration-300 ease-emphasized ${scrolled && !open ? "h-14" : "h-16"}`}>
        <div className="flex items-center gap-3">
          {/* La foto es un control propio (ampliar); el enlace a inicio es el nombre visible (WCAG 2.5.3). */}
          <AvatarLightbox name="Aimar Bayona" />
          <Link href="/" className="rounded-sm text-sm font-semibold tracking-tight text-foreground">
            Aimar Bayona
          </Link>
        </div>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item, spied);
              const isAnchor = item.href.startsWith("/#");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? (isAnchor ? "location" : "page") : undefined}
                    className={`group/nav relative inline-flex min-h-10 items-center rounded-full px-3 text-sm transition-colors duration-200 ${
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
          <ThemeSwitcher />
          <Link
            href="/cv"
            className="hidden min-h-10 items-center rounded-full bg-surface-inverse px-4 text-sm font-medium text-inverse-foreground transition-opacity hover:opacity-90 md:inline-flex"
          >
            CV
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="grid size-11 place-items-center rounded-full border border-border lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              <path className={`origin-center transition-transform duration-200 ${open ? "translate-y-[5px] rotate-45" : ""}`} d="M4 7h16" />
              <path className={`origin-center transition-transform duration-200 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} d="M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      <div
        id={menuId}
        ref={panelRef}
        hidden={!open}
        className="border-t border-border bg-background lg:hidden"
      >
        <nav aria-label="Principal (móvil)" className="container-pf py-4">
          <ul className="grid gap-1">
            {[...NAV_ITEMS, ...NAV_SECONDARY].map((item, i) => {
              const active = isActive(pathname, item, spied);
              return (
                <li key={item.href} className="pf-enter" style={{ animationDelay: `${i * 30}ms` }}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center justify-between rounded-md px-3 text-base ${active ? "bg-surface-2 font-medium" : "text-foreground"}`}
                  >
                    {item.label}
                    <span aria-hidden="true" className="font-mono text-xs text-subtle-foreground">0{i + 1}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
