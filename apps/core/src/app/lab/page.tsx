import type { Metadata } from "next";
import { LabPreview } from "@/components/home/LabPreview";
import { SequenceDiagram } from "@/components/diagrams/Diagrams";
import { Scramble } from "@/components/ui/scramble-text";

export const metadata: Metadata = {
  title: "Laboratorio de ingeniería",
  description: "Cuatro microfrontends (React, Angular, Vue y Svelte) integrados en un host Next.js mediante un protocolo postMessage tipado.",
  alternates: { canonical: "/lab" },
};

export default function LabIndexPage() {
  return (
    <div className="container-pf py-12 sm:py-16">
      <p className="eyebrow">Laboratorio de ingeniería</p>
      <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight text-foreground sm:text-[length:var(--text-3xl)]">
        <Scramble delay={120}>Cinco tecnologías, una identidad, un mismo estándar de ingeniería.</Scramble>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        Cada laboratorio es una aplicación independiente, con su propio build y su propio servidor, que el host carga bajo demanda. Comparten tokens de
        diseño y un contrato de mensajería. Son demostraciones técnicas abiertas, no proyectos comerciales.
      </p>
      <div className="mt-10">
        <LabPreview standalone />
      </div>
      <section aria-labelledby="protocolo" className="mt-16 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="protocolo" className="text-2xl font-semibold text-foreground"><Scramble trigger="view">Protocolo de integración</Scramble></h2>
          <p className="mt-3 text-muted-foreground">
            Handshake con reintentos, validación de origin y source, y esquemas por mensaje. El frame declara sus secciones y el host las presenta en su
            propia navegación. El frame nunca controla la navegación del host.
          </p>
        </div>
        <div className="lg:col-span-8">
          <SequenceDiagram />
        </div>
      </section>
    </div>
  );
}
