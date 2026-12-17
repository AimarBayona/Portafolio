import type { Metadata } from "next";
import Link from "next/link";
import { SdkPlayground } from "@/components/sdk/SdkPlayground";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "SDK Playground",
  description: "Demostración técnica de un componente de SDK: contrato tipado, configuración por props, validación, estados de carga y error, tiempo de espera y eventos.",
  alternates: { canonical: "/sdk-playground" },
};

/** Criterios que el componente cumple y que se comprueban usándolo aquí mismo. */
const CRITERIA = [
  ["Contrato pequeño y tipado", "Siete props. Lo obligatorio es qué campos y qué hacer al enviar; lo demás tiene valores por defecto."],
  ["Estados explícitos", "Inactivo, enviando, éxito y error. Ningún estado intermedio queda sin representar ni sin salida."],
  ["Accesible por defecto", "Etiquetas asociadas, aria-invalid, mensajes enlazados con aria-describedby y un resumen de errores que recibe el foco."],
  ["Eventos, no efectos ocultos", "El SDK emite eventos y el producto decide si los envía a analítica, a logs o a ninguna parte."],
  ["Errores recuperables", "Un rechazo o un tiempo agotado no rompe el formulario: conserva los datos y ofrece reintentar."],
] as const;

export default function SdkPlaygroundPage() {
  return (
    <div className="container-pf py-12 sm:py-16">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/projects/sdk-sura", label: "SDKs internos" }, { label: "SDK Playground" }]}
        eyebrow="Demostración técnica · SDK Playground"
        title="Un componente de SDK, con su contrato a la vista."
        intro={
          <p>
            Implementación propia para este portafolio; no es el SDK corporativo ni reproduce su código. Muestra con qué criterios diseño componentes que comparten varias aplicaciones. El contexto
            profesional está en la{" "}
            <Link href="/projects/sdk-sura" className="text-foreground underline underline-offset-4">
              ficha de SDKs y librerías internas
            </Link>
            .
          </p>
        }
      />

      <div className="mt-12">
        <SdkPlayground />
      </div>

      <section aria-labelledby="criteria" className="mt-16">
        <h2 id="criteria" className="text-2xl font-semibold text-foreground">
          Criterios de diseño
        </h2>
        <ol className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {CRITERIA.map(([title, body], i) => (
            <li key={title} className="bg-surface p-5">
              <span className="font-mono text-xs text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Código: <span className="font-mono text-foreground">apps/core/src/components/sdk/sdk-form.tsx</span>. Los campos y el servicio son ficticios; nada sale del navegador.
        </p>
      </section>
    </div>
  );
}
