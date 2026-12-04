import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { profile } from "@portfolio/content";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeProvider, themeInitScript } from "@/components/theme/ThemeProvider";
import { SITE_URL } from "@/config/site";
import { personJsonLd } from "@/lib/structured-data";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#f6f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
          <SiteHeader />
          <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
