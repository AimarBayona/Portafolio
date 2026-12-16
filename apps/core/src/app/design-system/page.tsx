import type { Metadata } from "next";
import { ComponentGallery } from "@/components/design-system/ComponentGallery";
import { TokenExplorer } from "@/components/design-system/TokenExplorer";
import { PageHeader } from "@/components/ui/page-header";
import { readTokenFacts } from "@/lib/repo-facts";

export const metadata: Metadata = {
  title: "Design System",
  description: "Tokens CSS compartidos por Next.js, React, Angular, Vue y Svelte, con su valor calculado y su correspondencia en Tailwind y Bootstrap; componentes y patrones con variantes, estados y accesibilidad.",
  alternates: { canonical: "/design-system" },
};

export default async function DesignSystemPage() {
  const tokens = await readTokenFacts();
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Design System" }]}
        eyebrow="Design System Explorer"
        title="Un archivo de tokens, cinco aplicaciones."
        intro={
          <p>
            El host Next.js y los cuatro microfrontends comparten packages/design-tokens/src/tokens.css, que se proyecta a Tailwind v4 (host, React, Vue, Svelte) y a Bootstrap 5.3 (Angular). Cambia el tema o las
            preferencias en Configuración y los valores de esta tabla cambian con ellos.
          </p>
        }
      />
      <section aria-labelledby="tokens-t" className="mt-12">
        <h2 id="tokens-t" className="text-2xl font-semibold text-foreground">Tokens</h2>
        <div className="mt-5"><TokenExplorer tokens={tokens} /></div>
      </section>
      <section aria-labelledby="comp-t" className="mt-16">
        <h2 id="comp-t" className="text-2xl font-semibold text-foreground">Componentes y patrones</h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Componentes del host y patrones nativos (dialog, details, aria-live) construidos sólo con tokens. Las props se modifican en vivo y el bloque «Uso» se
          genera a partir de ellas.
        </p>
        <div className="mt-6"><ComponentGallery /></div>
      </section>
    </div>
  );
}
