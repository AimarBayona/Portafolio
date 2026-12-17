/* Piezas de interfaz pequeñas y sin estado propio. */
import type { ReactNode } from "react";
import { ApiError, errorMessage } from "../api/client.js";
import type { CaseStatus, Role } from "../domain/types.js";
import { STATUS_LABEL } from "../domain/workflow.js";

const STATUS_TONE: Record<CaseStatus, string> = {
  draft: "bg-surface-2 text-muted-foreground",
  submitted: "bg-primary-soft text-primary-ink",
  in_review: "bg-primary-soft text-primary-ink",
  info_requested: "bg-warning-surface text-warning",
  approved: "bg-success-surface text-success",
  rejected: "bg-danger-surface text-danger",
  closed: "bg-surface-2 text-muted-foreground",
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function RoleBadge({ role, label }: { role: Role; label: string }) {
  const tone = role === "admin" ? "bg-secondary text-secondary-foreground" : role === "operator" ? "bg-primary-soft text-primary-ink" : "bg-surface-2 text-muted-foreground";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}

export function Spinner({ label = "Cargando…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-border-strong border-t-transparent motion-reduce:animate-none" />
      {label}
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const id = error instanceof ApiError ? error.problem.correlationId : undefined;
  return (
    <div role="alert" className="rounded-md border border-danger bg-danger-surface p-4 text-sm text-danger">
      <p className="font-medium">{errorMessage(error)}</p>
      {id ? <p className="mt-1 font-mono text-xs">Referencia: {id}</p> : null}
      {onRetry ? (
        <button type="button" className="btn btn-sm mt-3" onClick={onRetry}>
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-medium">{title}</p>
      {children ? <div className="mt-2 text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}
