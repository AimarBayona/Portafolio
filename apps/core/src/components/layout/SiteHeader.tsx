"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { NAV_ITEMS } from "@/config/site";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

function isActive(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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
      <div className="container-pf flex h-16 items-center justify-between gap-4">
        {/* Nombre accesible = texto visible (WCAG 2.5.3): en móvil el nombre queda sólo para lectores de pantalla. */}
        <Link href="/" className="group flex items-center gap-3 rounded-sm">
            {/* insert image me.jpeg, and click expand img */}
          <img
            src="/me.jpeg"
            alt=""
            className="h-10 w-10 rounded-full border border-border object-cover transition-transform duration-200 group-hover:scale-105"
          />  
          
          <span className="sr-only text-sm font-semibold tracking-tight text-foreground sm:not-sr-only">Aimar Bayona</span>
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-10 items-center rounded-full px-3 text-sm transition-colors duration-150 ${
                      active ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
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
            {[...NAV_ITEMS, { href: "/cv", label: "CV" } as const].map((item, i) => {
              const active = isActive(pathname, item.href);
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
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4 sm:hidden">
            <span className="text-sm text-muted-foreground">Tema</span>
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
