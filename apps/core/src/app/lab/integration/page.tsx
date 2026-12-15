import type { Metadata } from "next";
import { RecordExchange } from "@/components/lab/RecordExchange";
import { Chapter, PageHeader } from "@/components/ui/page-header";
import { FRAME_URLS } from "@/config/site";

export const metadata: Metadata = {
  title: "Angular ↔ React · intercambio de datos",
  description:
    "Demostración funcional: Angular y React editan el mismo registro a través del host Next.js, con validación de contrato, control de revisión, conflictos y pérdida de conexión.",
  alternates: { canonical: "/lab/integration" },
};

const MECHANISMS = [
  {
    name: "postMessage vía host",
    when: "Microfrontends en orígenes distintos dentro de una misma página.",
    limits: "Hay que validar origin, source y esquema en cada mensaje; el host debe mediar.",
    used: "Sí: es el mecanismo de esta demostración.",
  },
  {
    name: "Parámetros de URL",
    when: "Estado inicial, enlaces compartibles, deep links.",
    limits: "Tamaño limitado, visible en historial y registros; no sirve para cambios continuos.",
    used: "Sí, en otro punto: el enlace compartible de Configuración (?cfg=).",
  },
  {
    name: "Cookies",
    when: "Sesión o preferencias que el servidor necesita leer.",
    limits: "Ámbito por dominio: no se comparten entre orígenes distintos (los frames viven en otros dominios); viajan en cada petición.",
    used: "No: los frames están en otros orígenes y no hay servidor que las lea.",
  },
  {
    name: "Backend compartido",
    when: "El dato es de negocio y debe persistir y auditarse.",
    limits: "Latencia de red, necesita API, autenticación y control de concurrencia en servidor.",
    used: "No en este portafolio estático. Es lo que usaría en producción; el control de revisión de esta demo es el mismo patrón.",
  },
  {
    name: "BroadcastChannel",
    when: "Pestañas o frames del mismo origen.",
    limits: "Sólo mismo origen: no comunica orígenes distintos. Sin validación ni mediador por defecto.",
    used: "No: los frames tienen orígenes distintos. El host sincroniza sus pestañas con el evento storage.",
  },
];

const STEPS = [
  "En Angular, cambia el título o la estimación y pulsa «Enviar a React». El host valida, sube la revisión y React recibe el cambio.",
  "En React, modifica el estado y pulsa «Devolver a Angular». Angular recibe la revisión nueva.",
  "Pulsa «Enviar con error» en cualquiera de los dos: el host rechaza el registro y la aplicación muestra los motivos; el otro frame no recibe nada.",
  "Edita en Angular sin enviar, cambia algo en React y envíalo; después envía desde Angular: el host detecta el conflicto de revisión y no pisa el cambio de React.",
  "Activa «Cortar enlace» en React y envía desde Angular: el cambio queda pendiente para React. Envía desde React con el enlace cortado: no recibe confirmación y conserva el borrador. Al restablecer el enlace, el host entrega lo pendiente.",
];

export default function IntegrationPage() {
  return (
    <div className="container-pf py-10 sm:py-14">
      <PageHeader
        crumbs={[{ href: "/", label: "Inicio" }, { href: "/lab", label: "Laboratorio" }, { label: "Angular ↔ React" }]}
        eyebrow="Laboratorio · Integración de datos"
        title="Angular y React editan el mismo registro."
        intro={
          <p>
            Datos de negocio, no sólo el tema: una solicitud ficticia viaja de Angular a React y vuelve. Los dos frames no se conocen; el host Next.js es la fuente de verdad,
            valida cada propuesta con el contrato de <code className="font-mono text-base">@portfolio/contracts/records</code> y resuelve la concurrencia por revisión.
          </p>
        }
      />

      <div className="mt-10">
        <RecordExchange urls={{ angular: FRAME_URLS.angular, react: FRAME_URLS.react }} />
      </div>

      <div className="mt-20 grid gap-16">
        <Chapter id="probar" index="01" title="Qué probar">
          <ol className="grid gap-3">
            {STEPS.map((s, i) => (
              <li key={s} className="grid grid-cols-[2rem_1fr] gap-3 rounded-md border border-border bg-surface p-4 text-foreground">
                <span className="font-mono text-sm text-subtle-foreground">{String(i + 1).padStart(2, "0")}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </Chapter>

        <Chapter id="contrato" index="02" title="Contrato y flujo">
          <div className="grid gap-4 text-foreground">
            <p className="max-w-3xl leading-relaxed">
              <strong>RECORD_PUSH</strong> (frame → host) lleva el registro propuesto y la revisión sobre la que se editó. El sobre se valida como cualquier mensaje del
              protocolo v2 (origin, source, versión, forma). Después, el host aplica las reglas del registro: campos cerrados, rangos, formato y una regla cruzada entre
              estado, prioridad y estimación. <strong>RECORD_STATE</strong> (host → frame) devuelve <code className="font-mono">synced</code>,{" "}
              <code className="font-mono">rejected</code> o <code className="font-mono">conflict</code> con los motivos.
            </p>
            <pre tabIndex={0} aria-label="Secuencia de mensajes" className="overflow-x-auto rounded-lg border border-border bg-surface p-4 font-mono text-xs leading-relaxed">
              {`Angular ── RECORD_PUSH { record, baseRevision: 4 } ──▶ host
host     validateRecord ✓  · baseRevision === 4 ✓  → revisión 5 · sessionStorage
host     ── RECORD_STATE { status: synced, revision: 5 } ──▶ Angular  (confirmación)
host     ── RECORD_STATE { status: synced, revision: 5 } ──▶ React    (difusión)

React    ── RECORD_PUSH { record, baseRevision: 4 } ──▶ host
host     baseRevision 4 ≠ 5  → RECORD_STATE { status: conflict, reasons } ──▶ React`}
            </pre>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Pruebas: las reglas de decisión (<code className="font-mono">decideRecordPush</code>) y la validación de ambos mensajes tienen tests unitarios en
              packages/contracts. La interfaz de ambos frames se verificó con tipado estricto (tsc y plantillas de Angular).
            </p>
          </div>
        </Chapter>

        <Chapter id="mecanismos" index="03" title="Mecanismos de comunicación">
          <div tabIndex={0} role="region" aria-label="Comparativa de mecanismos" className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="bg-surface-2 text-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Mecanismo</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Cuándo encaja</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Límites</th>
                  <th scope="col" className="px-4 py-3 font-semibold">¿Aquí?</th>
                </tr>
              </thead>
              <tbody>
                {MECHANISMS.map((m) => (
                  <tr key={m.name} className="border-t border-border align-top">
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">{m.name}</th>
                    <td className="px-4 py-3 text-muted-foreground">{m.when}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.limits}</td>
                    <td className="px-4 py-3 text-foreground">{m.used}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Chapter>

        <Chapter id="limites" index="04" title="Límites de la demostración">
          <ul className="grid gap-2 text-foreground">
            <li>El registro es ficticio y vive en el navegador (sessionStorage del host): no hay backend ni datos reales.</li>
            <li>«Cortar enlace» simula la partición en el host (descarta lo que llega del frame y encola lo que le debe); no corta la red real.</li>
            <li>Los frames de producción deben estar desplegados y autorizar el origen del host; si no, cada lado muestra su estado de error sin afectar al otro.</li>
          </ul>
        </Chapter>
      </div>
    </div>
  );
}
