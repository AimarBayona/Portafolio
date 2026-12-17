import { explainRecord, RECORD_PRIORITIES, RECORD_STATUSES, type RecordState, type SharedRecord } from "@portfolio/contracts";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useHost } from "../../host/context";
import { Button } from "../../shared/ui/Button";
import { SectionHeader } from "../../shared/ui/DemoFrame";

/** Sin respuesta del host en este plazo, el cambio queda pendiente (enlace cortado o host caído). */
const ACK_TIMEOUT_MS = 3000;

type Feedback = { tone: "ok" | "warn" | "error"; title: string; lines: string[] };

/**
 * Editor React del registro compartido. React no conoce a Angular: propone cambios al host
 * (RECORD_PUSH sobre la revisión que editó) y aplica lo que el host difunde (RECORD_STATE).
 * La validación local es la misma función del contrato que usa el host (explainRecord), pero
 * la autoridad es el host: «Enviar con error» salta la validación local a propósito.
 */
export default function ExchangeSection() {
  const { embedded, connected, record, pushRecord, reportInteraction } = useHost();
  const ids = useId();
  const [seen, setSeen] = useState<RecordState | null>(null);
  const [draft, setDraft] = useState<SharedRecord | null>(null);
  const [base, setBase] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Estado entrante del host: se ajusta durante el render (patrón recomendado frente a un efecto).
  if (record && record !== seen) {
    setSeen(record);
    const mine = pending !== null;
    if (record.status === "synced") {
      if (mine || !dirty || !draft) {
        setDraft(record.record);
        setBase(record.revision);
        setDirty(false);
      }
      setPending(null);
      setFeedback(
        mine
          ? { tone: "ok", title: `Confirmado: revisión ${record.revision}`, lines: ["El host aceptó el cambio y lo reenvió a Angular."] }
          : record.record.updatedBy === "angular"
            ? dirty
              ? { tone: "warn", title: `Angular publicó la revisión ${record.revision}`, lines: [`Tu borrador sigue sobre la revisión ${base}: al enviarlo, el host lo tratará como conflicto.`] }
              : { tone: "ok", title: `Recibido de Angular: revisión ${record.revision}`, lines: [] }
            : null,
      );
    } else {
      setPending(null);
      setFeedback({
        tone: "error",
        title: record.status === "conflict" ? "Conflicto: otra aplicación cambió el registro" : "El host rechazó el cambio",
        lines: record.reasons,
      });
    }
  }

  // Sin confirmación a tiempo: el cambio queda como pendiente y se puede reenviar.
  useEffect(() => {
    if (pending === null) return;
    const timer = window.setTimeout(() => {
      setPending(null);
      setFeedback({ tone: "warn", title: "Sin respuesta del host", lines: ["El enlace parece cortado. El borrador se conserva: reenvíalo cuando vuelva la conexión."] });
    }, ACK_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);

  if (!embedded) {
    return (
      <div className="grid gap-6">
        <SectionHeader eyebrow="Intercambio" title="Registro compartido con Angular">
          Esta sección necesita al host: ábrela desde la página «Angular ↔ React» del portafolio, donde ambas aplicaciones intercambian el mismo registro.
        </SectionHeader>
      </div>
    );
  }

  const update = <K extends keyof SharedRecord>(key: K, value: SharedRecord[K]) => {
    if (!draft) return;
    setDraft({ ...draft, [key]: value });
    setDirty(true);
  };

  const send = (payload: Record<string, unknown>, label: string) => {
    if (!pushRecord(payload, base)) {
      setFeedback({ tone: "warn", title: "Sin conexión con el host", lines: ["El cambio no se envió; el borrador se conserva."] });
      return;
    }
    setPending(Date.now());
    setFeedback(null);
    reportInteraction("exchange:push", label);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const errors = explainRecord(draft);
    if (errors.length) {
      setFeedback({ tone: "error", title: "Revisa el formulario", lines: errors });
      return;
    }
    send({ ...draft }, `revisión ${base}`);
  };

  const local = draft ? explainRecord(draft) : [];

  return (
    <div className="grid gap-6">
      <SectionHeader eyebrow="Intercambio · React" title="Edita y devuelve a Angular">
        React recibe el registro del host, lo edita con un formulario controlado y lo devuelve. Validación local para la experiencia; la autoridad es el host.
      </SectionHeader>

      {!draft ? (
        <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground">
          {connected ? "Esperando el registro del host…" : "Conectando con el host…"}
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5" aria-describedby={`${ids}-meta`}>
          <p id={`${ids}-meta`} className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
            <span>{draft.id}</span>
            <span>base: revisión {base}</span>
            <span>último editor: {seen?.record.updatedBy ?? "—"}</span>
            {dirty ? <span className="text-warning">borrador sin enviar</span> : null}
          </p>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-foreground">Título</span>
            <input
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
              aria-invalid={local.some((l) => l.startsWith("title"))}
              className="min-h-10 rounded-md border border-border-strong bg-background px-3 text-foreground"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-foreground">Prioridad</span>
              <select value={draft.priority} onChange={(e) => update("priority", e.target.value as SharedRecord["priority"])} className="min-h-10 rounded-md border border-border-strong bg-background px-2 text-foreground">
                {RECORD_PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-foreground">Estado</span>
              <select value={draft.status} onChange={(e) => update("status", e.target.value as SharedRecord["status"])} className="min-h-10 rounded-md border border-border-strong bg-background px-2 text-foreground">
                {RECORD_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-foreground">Estimación (h)</span>
              <input
                type="number"
                inputMode="numeric"
                value={Number.isFinite(draft.estimate) ? draft.estimate : ""}
                onChange={(e) => update("estimate", e.target.valueAsNumber)}
                aria-invalid={local.some((l) => l.startsWith("estimate") || l.includes("200 h"))}
                className="min-h-10 rounded-md border border-border-strong bg-background px-3 text-foreground"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending !== null || !connected}>
              {pending !== null ? "Esperando al host…" : "Devolver a Angular"}
            </Button>
            <Button variant="outline" disabled={pending !== null || !connected} onClick={() => send({ ...draft, estimate: 0, owner: "x" }, "payload inválido")}>
              Enviar con error
            </Button>
            {seen && (seen.status === "conflict" || dirty) ? (
              <Button
                variant="outline"
                onClick={() => {
                  setDraft(seen.record);
                  setBase(seen.revision);
                  setDirty(false);
                  setFeedback(null);
                }}
              >
                Cargar la revisión vigente ({seen.revision})
              </Button>
            ) : null}
          </div>
        </form>
      )}

      <div role="status" aria-live="polite">
        {feedback ? (
          <div
            className={`grid gap-1 rounded-lg border p-4 text-sm ${feedback.tone === "ok" ? "border-success/40 bg-success-surface" : feedback.tone === "warn" ? "border-warning/50 bg-warning-surface" : "border-danger/40 bg-danger-surface"}`}
          >
            <p className="font-medium text-foreground">{feedback.title}</p>
            {feedback.lines.length ? (
              <ul className="list-disc pl-5 text-foreground">
                {feedback.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
