/* Auditoría del espacio (sólo Administrador; el servidor responde 403 a los demás roles). */
import { Link } from "react-router";
import { ApiError } from "../api/client.js";
import { useAudit, useMeta } from "../api/hooks.js";
import { formatDate } from "../ui/format.js";
import { Empty, ErrorNote, Spinner } from "../ui/kit.js";

const ACTION_LABEL: Record<string, string> = {
  "session.start": "Entró como esta persona",
  "case.create": "Creó",
  "case.update": "Editó",
  "case.assign": "Asignó",
  "case.comment": "Comentó",
  "case.submit": "Envió",
  "case.take": "Tomó",
  "case.request_info": "Pidió información",
  "case.resume": "Aportó información",
  "case.approve": "Aprobó",
  "case.reject": "Rechazó",
  "case.close": "Cerró",
  "workspace.reset": "Restableció los datos",
};

export function AuditPage() {
  const audit = useAudit();
  const meta = useMeta();
  const users = new Map(meta.data?.users.map((u) => [u.id, u.name]));
  const items = audit.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <>
      <p className="eyebrow">Control</p>
      <h1 className="mt-1 text-3xl font-semibold">Auditoría</h1>
      <p className="mt-2 text-sm text-muted-foreground">Cada acción queda registrada con su actor y un identificador de correlación de la petición.</p>
      {audit.isPending ? <Spinner /> : null}
      {audit.error ? (
        audit.error instanceof ApiError && audit.error.status === 403 ? (
          <p className="mt-6 text-muted-foreground">Sólo un administrador puede consultar la auditoría.</p>
        ) : (
          <div className="mt-6">
            <ErrorNote error={audit.error} onRetry={() => void audit.refetch()} />
          </div>
        )
      ) : null}
      {audit.data && items.length === 0 ? <Empty title="Todavía no hay acciones registradas en este espacio." /> : null}
      {items.length ? (
        <ol className="card mt-6 divide-y divide-border">
          {items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <time dateTime={a.at} className="w-40 shrink-0 text-xs text-muted-foreground">
                {formatDate(a.at)}
              </time>
              <span className="font-medium">{users.get(a.actorId) ?? a.actorId}</span>
              <span>{ACTION_LABEL[a.action] ?? a.action}</span>
              {a.target.startsWith("EXP-") ? (
                <Link to={`/expedientes/${a.target}`} className="font-mono hover:underline">
                  {a.target}
                </Link>
              ) : null}
              {a.correlationId ? <span className="ml-auto font-mono text-xs text-muted-foreground">{a.correlationId.slice(0, 8)}</span> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {audit.hasNextPage ? (
        <div className="mt-4 flex justify-center">
          <button type="button" className="btn" disabled={audit.isFetchingNextPage} onClick={() => void audit.fetchNextPage()}>
            Cargar más
          </button>
        </div>
      ) : null}
    </>
  );
}
