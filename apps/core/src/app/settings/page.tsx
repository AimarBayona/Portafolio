import type { Metadata } from "next";
import { ConfigurationCenter } from "@/components/settings/ConfigurationCenter";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Configuración",
  description: "Configuration Center: seis estrategias de composición, apariencia, accesibilidad y experiencia, con exportación, importación validada y enlace compartible.",
  alternates: { canonical: "/settings" },
};

export default function SettingsPage() {
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { label: "Configuración" }]}
        eyebrow="Configuration Center"
        title="Composición, apariencia y accesibilidad."
        intro={
          <p>
            Un modelo tipado (<code className="font-mono text-base">@portfolio/contracts/settings</code>) que el script inicial aplica antes del primer pintado.
            El contenido profesional no cambia: sólo su presentación.
          </p>
        }
      />
      <div className="mt-10">
        <ConfigurationCenter />
      </div>
    </div>
  );
}
