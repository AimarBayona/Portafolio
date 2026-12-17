/* Detalle de expediente: datos, acciones permitidas (calculadas por el servidor), asignación,
   edición cuando procede, comentarios e historial. */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useParams } from "react-router";
import { ApiError, errorMessage } from "../api/client.js";
import { useAssign, useCase, useComment, useMeta, usePatchCase, useTransition } from "../api/hooks.js";
import type { CaseDetail, TransitionOption } from "../domain/contracts.js";
import { money, visibleSections } from "../domain/forms.js";
import type { Activity, FormDef, FormValues, User } from "../domain/types.js";
import { STATUS_LABEL } from "../domain/workflow.js";
import { DataView } from "../forms/DataView.js";
import { ErrorSummary, FormSections } from "../forms/DynamicForm.js";
import { caseResolver, outgoing, type CaseContext, type CaseForm } from "../forms/caseForm.js";
import { formatDate, PRIORITY_LABEL, relative } from "../ui/format.js";
import { ErrorNote, Spinner, StatusBadge } from "../ui/kit.js";

export function CaseDetailPage() {
  const { id = "" } = useParams();
  const q = useCase(id);
  const meta = useMeta();
  const [editing, setEditing] = useState(false);

  if (q.isPending || meta.isPending) return <Spinner />;
  if (q.error) {
    return (
      <>
        <h1 className="text-3xl font-semibold">Expediente {id}</h1>
        <div className="mt-6">{q.error instanceof ApiError && q.error.status === 404 ? <p className="text-muted-foreground">No existe en tu espacio o no tienes acceso a él.</p> : <ErrorNote error={q.error} onRetry={() => void q.refetch()} />}</div>
        <Link to="/expedientes" className="btn mt-6">
          Volver a la bandeja
        </Link>
      </>
    );
  }
  if (meta.error) return <ErrorNote error={meta.error} onRetry={() => void meta.refetch()} />;

  const d = q.data;
  const c = d.case;
  const def = meta.data.forms[c.categoryId]!;
  const users = new Map(meta.data.users.map((u) => [u.id, u]));
  const category = meta.data.categories.find((x) => x.id === c.categoryId);

  return (
    <>
      <p className="eyebrow">
        <Link to="/expedientes" className="hover:underline">
          Expedientes
        </Link>{" "}
        / <span className="font-mono">{c.id}</span>
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold">{c.title}</h1>
        <div className="flex items-center gap-2">
          <StatusBadge status={c.status} />
          {c.overdue ? <span className="rounded-full bg-danger-surface px-2 py-0.5 text-xs font-medium text-danger">Vencido</span> : null}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {category?.name} · Prioridad {PRIORITY_LABEL[c.priority].toLowerCase()} · Creado por {users.get(c.createdBy)?.name} {relative(c.createdAt)}
        {c.dueAt && !c.resolvedAt ? ` · Vence ${relative(c.dueAt)}` : ""}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section aria-labelledby="datos" className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="datos" className="text-lg font-semibold">
                Datos
              </h2>
              {d.canEdit && !editing ? (
                <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
                  Editar
                </button>
              ) : null}
            </div>
            <div className="mt-4">{editing ? <EditCase d={d} def={def} onDone={() => setEditing(false)} /> : <DataView def={def} data={c.data} />}</div>
            {c.amount !== null ? (
              <p className="mt-4 border-t border-border pt-3 text-sm">
                Importe: <strong>{money(c.amount)}</strong>
              </p>
            ) : null}
          </section>
          <Timeline activity={d.activity} users={users} />
        </div>
        <aside className="space-y-6" aria-label="Acciones">
          <Actions d={d} />
          <Assignment d={d} users={users} />
          {d.canComment ? <CommentBox id={c.id} /> : null}
        </aside>
      </div>
    </>
  );
}

function Actions({ d }: { d: CaseDetail }) {
  const transition = useTransition();
  const [pending, setPending] = useState<TransitionOption | null>(null);
  const [comment, setComment] = useState("");
  const available = d.transitions.filter((t) => !t.blocked);
  const blocked = d.transitions.filter((t) => t.blocked);

  const run = (t: TransitionOption) => {
    if (t.requiresComment && !pending) {
      setPending(t);
      setComment("");
      return;
    }
    transition.mutate({ id: d.case.id, version: d.case.version, transition: t.id, comment }, { onSuccess: () => setPending(null) });
  };

  return (
    <section aria-labelledby="acciones" className="card p-5">
      <h2 id="acciones" className="text-lg font-semibold">
        Acciones
      </h2>
      {available.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No hay acciones disponibles para ti en este estado.</p> : null}
      {pending ? (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(pending);
          }}
        >
          <label htmlFor="comentario-accion" className="label">
            {pending.label}: comentario obligatorio
          </label>
          <textarea id="comentario-accion" className="input" required maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} autoFocus />
          <div className="flex gap-2">
            <button type="submit" className={`btn btn-sm ${pending.tone === "danger" ? "btn-danger" : "btn-primary"}`} disabled={!comment.trim() || transition.isPending}>
              Confirmar
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPending(null)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          {available.map((t) => (
            <button key={t.id} type="button" className={`btn ${t.tone === "primary" ? "btn-primary" : t.tone === "danger" ? "btn-danger" : ""}`} disabled={transition.isPending} onClick={() => run(t)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {transition.error ? (
        <div className="mt-3">
          <ErrorNote error={transition.error} />
        </div>
      ) : null}
      {blocked.length ? (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Acciones no disponibles ({blocked.length})</summary>
          <ul className="mt-2 space-y-1">
            {blocked.map((t) => (
              <li key={t.id}>
                <span className="font-medium">{t.label}:</span> <span className="text-muted-foreground">{t.blocked}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function Assignment({ d, users }: { d: CaseDetail; users: Map<string, User> }) {
  const assign = useAssign();
  const current = d.case.assigneeId ? users.get(d.case.assigneeId) : undefined;
  return (
    <section aria-labelledby="responsable" className="card p-5">
      <h2 id="responsable" className="text-lg font-semibold">
        Responsable
      </h2>
      <p className="mt-2 text-sm">{current ? `${current.name} · ${current.team}` : <span className="text-muted-foreground">Sin asignar</span>}</p>
      {d.canAssign ? (
        <div className="mt-3">
          <label htmlFor="asignar" className="label">
            Asignar a
          </label>
          <select
            id="asignar"
            className="input"
            value={d.case.assigneeId ?? ""}
            disabled={assign.isPending}
            onChange={(e) => assign.mutate({ id: d.case.id, version: d.case.version, assigneeId: e.target.value || null })}
          >
            <option value="">Sin asignar</option>
            {d.assignees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} · {u.team}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">Quien creó el expediente no puede revisarlo.</p>
          {assign.error ? <p className="mt-2 text-sm text-danger">{errorMessage(assign.error)}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

function CommentBox({ id }: { id: string }) {
  const comment = useComment();
  const [text, setText] = useState("");
  return (
    <section aria-labelledby="comentar" className="card p-5">
      <h2 id="comentar" className="text-lg font-semibold">
        Comentar
      </h2>
      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          comment.mutate({ id, message: text }, { onSuccess: () => setText("") });
        }}
      >
        <label htmlFor="nuevo-comentario" className="sr-only">
          Comentario
        </label>
        <textarea id="nuevo-comentario" className="input" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn-sm" disabled={!text.trim() || comment.isPending}>
          Añadir comentario
        </button>
        {comment.error ? <p className="text-sm text-danger">{errorMessage(comment.error)}</p> : null}
      </form>
    </section>
  );
}

function describe(a: Activity, users: Map<string, User>): string {
  switch (a.kind) {
    case "created":
      return "creó el expediente";
    case "updated":
      return "actualizó los datos";
    case "assigned":
      return a.message ? `asignó a ${users.get(a.message)?.name ?? a.message}` : "quitó la asignación";
    case "comment":
      return "comentó";
    default:
      return `${a.from ? `${STATUS_LABEL[a.from]} → ` : ""}${a.to ? STATUS_LABEL[a.to] : ""}`;
  }
}

function Timeline({ activity, users }: { activity: Activity[]; users: Map<string, User> }) {
  const items = [...activity].reverse();
  return (
    <section aria-labelledby="historial" className="card p-5">
      <h2 id="historial" className="text-lg font-semibold">
        Historial
      </h2>
      <ol className="mt-4 space-y-4 border-l border-border pl-5">
        {items.map((a) => (
          <li key={a.id} className="relative">
            <span aria-hidden="true" className={`absolute -left-[1.6rem] top-1.5 size-2.5 rounded-full ${a.kind === "transition" ? "bg-primary-ink" : "bg-border-strong"}`} />
            <p className="text-sm">
              <strong>{users.get(a.actorId)?.name ?? a.actorId}</strong> {describe(a, users)}
            </p>
            {a.message && a.kind !== "assigned" ? <p className="mt-1 rounded-sm bg-surface-2 px-3 py-2 text-sm">{a.message}</p> : null}
            <p className="mt-0.5 text-xs text-muted-foreground">
              <time dateTime={a.at}>{formatDate(a.at)}</time>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EditCase({ d, def, onDone }: { d: CaseDetail; def: FormDef; onDone: () => void }) {
  const patch = usePatchCase();
  const form = useForm<CaseForm, CaseContext>({ defaultValues: { title: d.case.title, priority: d.case.priority, data: d.case.data as CaseForm["data"] }, resolver: caseResolver, context: { def }, mode: "onTouched" });
  const [submitted, setSubmitted] = useState(false);
  const data = useWatch({ control: form.control, name: "data" }) as FormValues;
  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={form.handleSubmit(
        (v) =>
          patch.mutate(
            { id: d.case.id, version: d.case.version, title: v.title.trim(), priority: v.priority, data: outgoing(def, v.data) },
            {
              onSuccess: onDone,
              onError: (e) => {
                if (e instanceof ApiError && e.problem.errors) for (const [k, m] of Object.entries(e.problem.errors)) form.setError(`data.${k}` as never, { type: "server", message: m });
              },
            },
          ),
        () => setSubmitted(true),
      )}
    >
      <ErrorSummary form={form} show={submitted} />
      <div>
        <label htmlFor="f-title" className="label">
          Título
        </label>
        <input id="f-title" className="input" maxLength={160} {...form.register("title")} />
      </div>
      <FormSections form={form} sections={visibleSections(def, data)} />
      {patch.error ? <ErrorNote error={patch.error} /> : null}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={patch.isPending || form.formState.isValidating}>
          Guardar cambios
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
