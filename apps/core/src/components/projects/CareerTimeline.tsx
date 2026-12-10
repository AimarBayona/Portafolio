import { experiences } from "@portfolio/content";

const toMonths = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return (y ?? 0) * 12 + ((m ?? 1) - 1);
};

/**
 * Línea temporal de la trayectoria con la experiencia del proyecto resaltada.
 * Sólo experiencias con periodo documentado. Una experiencia en curso se extiende hasta el
 * borde con un degradado: no depende de la fecha de build ni del reloj del servidor.
 */
export function CareerTimeline({ highlight }: { highlight: string | null }) {
  const dated = experiences.filter((e) => e.period.start);
  const start = Math.min(...dated.map((e) => toMonths(e.period.start)));
  // Último hito documentado + margen; lo que está en curso llega hasta el final.
  const end = Math.max(...dated.flatMap((e) => [toMonths(e.period.start), e.period.end ? toMonths(e.period.end) : 0])) + 7;
  const span = end - start;
  const years: number[] = [];
  for (let y = Math.ceil(start / 12); y * 12 < end; y++) years.push(y);

  return (
    <figure role="group" aria-label="Línea temporal de la trayectoria" className="rounded-lg border border-border bg-surface p-4 sm:p-5">
      <ol className="grid gap-2">
        {dated.map((e) => {
          const s = toMonths(e.period.start) - start;
          const ongoing = !e.period.end;
          const len = ongoing ? span - s : toMonths(e.period.end!) + 1 - toMonths(e.period.start);
          const on = e.id === highlight;
          return (
            <li key={e.id} className="grid gap-1 sm:grid-cols-[12rem_1fr] sm:items-center sm:gap-4">
              <span className={`text-xs ${on ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                {e.company}
                <span className="block font-mono text-[0.6875rem] font-normal text-subtle-foreground">{e.period.label}</span>
              </span>
              <span className="relative h-2.5 rounded-full bg-surface-2">
                <span
                  className={`absolute inset-y-0 rounded-full ${on ? "bg-primary ring-1 ring-primary-ink" : "bg-border-strong"} ${ongoing ? "rounded-r-none [mask-image:linear-gradient(to_right,#000_70%,transparent)]" : ""}`}
                  style={{ left: `${(s / span) * 100}%`, width: `${(len / span) * 100}%` }}
                />
              </span>
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="relative mt-3 hidden h-4 font-mono text-[0.625rem] text-subtle-foreground sm:ml-[13rem] sm:block">
        {years.map((y) => (
          <span key={y} className="absolute border-l border-border-strong pl-1" style={{ left: `${((y * 12 - start) / span) * 100}%` }}>
            {y}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 text-xs text-muted-foreground">
        {highlight ? "Resaltada: experiencia en la que se desarrolló este proyecto." : "Proyecto propio, fuera de la trayectoria laboral."}
      </figcaption>
    </figure>
  );
}
