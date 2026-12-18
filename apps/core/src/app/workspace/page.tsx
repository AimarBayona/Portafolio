import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Suspense } from "react";
import { Workspace, WorkspaceSkeleton } from "@/components/workspace/Workspace";
import { FRAME_URLS } from "@/config/site";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Computadora virtual del portafolio: abre los microfrontends React, Angular, Vue y Svelte en pestañas, pantalla dividida o cuadrícula, con preferencias propias por aplicación.",
  alternates: { canonical: "/workspace" },
};

export default function WorkspacePage() {
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/lab", label: "Laboratorio" }, { label: "Workspace" }]}
        eyebrow="Experience Engine · demostración técnica"
        title="Varias aplicaciones, un mismo escritorio."
        intro={
          <p>
            Cada ventana es un microfrontend real desplegado en su propio dominio y conectado por el protocolo postMessage del host. Pestañas con historial, barra de
            direcciones, zoom, dispositivos, pantalla dividida y preferencias que cada aplicación puede sobrescribir sin tocar las globales.
          </p>
        }
      />
      <div className="mt-8">
        <Suspense fallback={<WorkspaceSkeleton />}>
          <Workspace frameUrls={FRAME_URLS} />
        </Suspense>
      </div>
    </div>
  );
}
