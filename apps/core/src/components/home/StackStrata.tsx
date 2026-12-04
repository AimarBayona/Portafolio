/**
 * Visualización del recorrido full stack documentado en el CV: capas de una solución
 * corporativa y las tecnologías usadas en cada una. La capa de interfaz se marca como
 * fortaleza principal (CV: "principal área de especialización").
 */
const LAYERS = [
  { name: "Interfaz", detail: "React · Next.js · TypeScript · Angular", note: "Fortaleza principal", primary: true },
  { name: "Plataformas", detail: "Form.io · Prismic · SDKs internos", note: "Estandarización", primary: true },
  { name: "Servicios", detail: "Java · Spring Boot · Node.js · Express", note: "APIs REST", primary: false },
  { name: "Integración", detail: "REST · Service Bus · múltiples cores", note: "Sincronización", primary: false },
  { name: "Datos", detail: "Oracle · PL/SQL · MongoDB · MySQL", note: "Consultas y lógica", primary: false },
];

export function StackStrata() {
  return (
    <figure className="rounded-lg border border-border bg-surface p-4 shadow-md sm:p-5" aria-labelledby="strata-caption">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="eyebrow">Recorrido de una solución</span>
        <span className="font-mono text-[0.6875rem] text-subtle-foreground">fuente: CV</span>
      </div>
      <ol className="relative mt-4 grid gap-2">
        <span aria-hidden="true" className="absolute bottom-4 left-[0.6875rem] top-4 w-px bg-border-strong" />
        {LAYERS.map((layer, i) => (
          <li key={layer.name} className="relative flex items-start gap-3">
            <span
              aria-hidden="true"
              className={`relative z-10 mt-3 grid size-[1.375rem] shrink-0 place-items-center rounded-full border font-mono text-[0.625rem] ${
                layer.primary ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-surface text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
            <div
              className={`min-w-0 flex-1 rounded-md border px-3 py-2.5 transition-colors duration-200 hover:border-border-strong ${
                layer.primary ? "border-primary/30 bg-primary-soft" : "border-border bg-surface-2/60"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{layer.name}</span>
                <span className="font-mono text-[0.6875rem] text-muted-foreground">{layer.note}</span>
              </div>
              <p className="mt-0.5 truncate text-[0.8125rem] text-muted-foreground" title={layer.detail}>
                {layer.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption id="strata-caption" className="mt-4 text-xs text-subtle-foreground">
        Especialización en Frontend con participación práctica en servicios, integración y datos.
      </figcaption>
    </figure>
  );
}
