import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { profile } from "@portfolio/content";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ContextPanel, FloatingNav, SiteSidebar } from "@/components/layout/ShellNavigation";
import { Onboarding } from "@/components/onboarding/Onboarding";
import { Customizer } from "@/components/settings/Customizer";
import { SettingsProvider } from "@/components/settings/SettingsProvider";
import { settingsInitSnippet } from "@portfolio/contracts";
import { ThemeProvider, themeInitScript } from "@/components/theme/ThemeProvider";
import { AmbientLayer } from "@/components/ui/ambient-layer";
import { PointerSpotlight } from "@/components/ui/pointer-spotlight";
import { SITE_URL } from "@/config/site";
import { personJsonLd } from "@/lib/structured-data";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
// Serif editorial sólo para acentos (un peso, dos estilos). Sin preload: no compite con el LCP.
// Sólo cursiva: es el único estilo que usa --font-display, y aparece en el enunciado del hero
// (candidato a LCP), por eso se precarga: un único woff2 en lugar de dos tardíos.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: "italic", display: "swap" });

const description = `${profile.name} — ${profile.headline}. ${profile.positioning}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${profile.name} · ${profile.headline}`, template: `%s · ${profile.name}` },
  description,
  applicationName: "Portafolio de Aimar Bayona",
  authors: [{ name: profile.name }],
  creator: profile.name,
  keywords: ["Frontend Architecture", "React", "Next.js", "TypeScript", "Full Stack", "Microfrontends", "Spring Boot", "Oracle"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    locale: "es_CO",
    url: "/",
    siteName: profile.name,
    title: `${profile.name} · ${profile.headline}`,
    description,
    firstName: "Aimar",
    lastName: "Bayona Barrientos",
  },
  twitter: { card: "summary_large_image", title: `${profile.name} · ${profile.headline}`, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    // Paleta por defecto (Ivory & Surf); el resto se aplica en cliente.
    { media: "(prefers-color-scheme: light)", color: "#eee3cc" },
    { media: "(prefers-color-scheme: dark)", color: "#151515" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-theme="light" data-palette="ivory" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Configuración del visitante (layout, densidad, accesibilidad…) antes del primer pintado. */}
        <script dangerouslySetInnerHTML={{ __html: settingsInitSnippet() }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJsonLd() }} />
      </head>
      <body className="flex min-h-full flex-col">
        <div id="top-sentinel" aria-hidden="true" className="absolute top-0 h-px w-px" />
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-md focus:bg-surface-inverse focus:px-4 focus:py-2 focus:text-inverse-foreground"
        >
          Saltar al contenido
        </a>
        <ThemeProvider>
          <SettingsProvider>
            <AmbientLayer />
            <PointerSpotlight />
            {/*
              Shell común a las nueve estrategias de composición (config/layouts.ts). Todas las
              piezas se renderizan siempre en la misma posición y el CSS decide cuáles se ven
              según html[data-layout]: cambiar de layout nunca remonta <main> ni su contenido.
            */}
            <div className="app-shell">
              <SiteSidebar />
              <div className="shell-column">
                <SiteHeader />
                <div className="shell-body">
                  <main id="contenido" tabIndex={-1} className="shell-main outline-none">
                    {children}
                  </main>
                  <ContextPanel />
                </div>
                <SiteFooter />
              </div>
            </div>
            <FloatingNav />
            <Customizer />
            <Suspense fallback={null}>
              <Onboarding />
            </Suspense>
          </SettingsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
