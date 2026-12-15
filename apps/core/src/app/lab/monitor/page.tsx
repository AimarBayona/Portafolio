import type { Metadata } from "next";
import { Cockpit } from "@/components/cockpit/Cockpit";
import { ArchitectureExplorer, QualityCenter } from "@/components/cockpit/RepoModules";
import { PageHeader } from "@/components/ui/page-header";
import { readPackages, readQualityReport } from "@/lib/repo-facts";

export const metadata: Metadata = {
  title: "Monitor del ecosistema",
  description:
    "Observabilidad del ecosistema de microfrontends: estado y handshake de React, Angular, Vue y Svelte, flujo de mensajes postMessage, validación de contratos, sincronización de tema, métricas y calidad.",
  alternates: { canonical: "/lab/monitor" },
};

export default async function MonitorPage() {
  const [packages, report] = await Promise.all([readPackages(), readQualityReport()]);
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/lab", label: "Laboratorio" }, { label: "Monitor" }]}
        eyebrow="Monitor del ecosistema"
        title="Lo que ocurre entre el host y los microfrontends, en este navegador."
        intro={
          <p>
            Monta los microfrontends, ejecuta el handshake, envía mensajes válidos e inválidos, corta la conexión y observa la recuperación. Cada indicador
            procede de un evento o un estado real; las simulaciones están rotuladas. No expone secretos ni herramientas administrativas.
          </p>
        }
      />
      <div className="mt-6">
        <Cockpit architecture={<ArchitectureExplorer packages={packages} />} quality={<QualityCenter report={report} />} />
      </div>
    </div>
  );
}
