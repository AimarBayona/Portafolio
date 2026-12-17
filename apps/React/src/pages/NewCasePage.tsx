/* Alta de expediente en pasos: tipo, secciones del formulario dinámico y revisión. El progreso se
   guarda en este navegador mientras se escribe y se puede recuperar al volver. */
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { ApiError } from "../api/client.js";
import { useCreateCase, useMeta, useSession, useTransition } from "../api/hooks.js";
import { computeAmount, money, visibleSections } from "../domain/forms.js";
import type { FormDef, FormValues, Priority } from "../domain/types.js";
import { DataView } from "../forms/DataView.js";
import { ErrorSummary, FormSections } from "../forms/DynamicForm.js";
import { caseResolver, type CaseContext, fieldNames, inputId, outgoing, type CaseForm } from "../forms/caseForm.js";
import { PRIORITY_LABEL, relative } from "../ui/format.js";
import { ErrorNote, Spinner } from "../ui/kit.js";

type Saved = { categoryId: string; title: string; priority: Priority; data: CaseForm["data"]; step: number; savedAt: string };

const EMPTY: CaseForm = { title: "", priority: "medium", data: {} };

function initialData(def: FormDef | undefined): CaseForm["data"] {
  const out: CaseForm["data"] = {};
  for (const s of def?.sections ?? []) if (s.repeatable) out[s.id] = Array.from({ length: s.repeatable.min }, () => ({}));
  return out;
}

export function NewCasePage() {
  const { data: session } = useSession();
  const meta = useMeta();
  const navigate = useNavigate();
  const create = useCreateCase();
  const transition = useTransition();
  const storageKey = session ? `atlas:nuevo:${session.workspace.id}:${session.user.id}` : "";

  const [categoryId, setCategoryId] = useState("");
  const [step, setStep] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [recovered, setRecovered] = useState<Saved | null>(() => {
    try {
      const raw = storageKey ? localStorage.getItem(storageKey) : null;
      return raw ? (JSON.parse(raw) as Saved) : null;
    } catch {
      return null;
    }
  });
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [serverError, setServerError] = useState<unknown>(null);

  const def = categoryId ? meta.data?.forms[categoryId] : undefined;
  const form = useForm<CaseForm, CaseContext>({ defaultValues: EMPTY, resolver: caseResolver, context: { def }, mode: "onTouched" });
  const values = useWatch({ control: form.control }) as CaseForm;
  const data = (values.data ?? {}) as FormValues;

  const sections = def ? visibleSections(def, data) : [];
  const steps = ["Tipo", ...sections.map((s) => s.title), "Revisión"];
  const last = steps.length - 1;
  const category = meta.data?.categories.find((c) => c.id === categoryId);

  // Autoguardado local con espera. Sólo tras elegir tipo y mientras no se haya ofrecido recuperar.
  useEffect(() => {
    if (!storageKey || !categoryId || recovered) return;
    const t = setTimeout(() => {
      const saved: Saved = { categoryId, title: values.title, priority: values.priority, data: values.data, step, savedAt: new Date().toISOString() };
      try {
        localStorage.setItem(storageKey, JSON.stringify(saved));
        setSavedAt(saved.savedAt);
      } catch {
        /* sin almacenamiento: no hay autoguardado */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [values, categoryId, step, storageKey, recovered]);

  if (meta.isPending) return <Spinner />;
  if (meta.error) return <ErrorNote error={meta.error} onRetry={() => void meta.refetch()} />;
  if (!session?.permissions.includes("case.create")) {
    return (
      <>
        <h1 className="text-3xl font-semibold">Nuevo expediente</h1>
        <p className="mt-4 text-muted-foreground">Tu rol sólo permite consultar expedientes.</p>
      </>
    );
  }

  const chooseCategory = (id: string) => {
    setCategoryId(id);
    form.setValue("data", initialData(meta.data?.forms[id]));
    form.clearErrors("data");
  };

  const recover = (s: Saved) => {
    setCategoryId(s.categoryId);
    form.reset({ title: s.title, priority: s.priority, data: s.data });
    setStep(Math.min(s.step, 1 + visibleSections(meta.data!.forms[s.categoryId]!, s.data as FormValues).length));
    setRecovered(null);
  };
  const discard = () => {
    localStorage.removeItem(storageKey);
    setRecovered(null);
  };

  const focusFirstError = () => requestAnimationFrame(() => document.getElementById("error-summary")?.focus());

  const next = async () => {
    const names = step === 0 ? ["title"] : fieldNames(sections.slice(step - 1, step), data);
    if (step === 0 && !categoryId) return;
    const ok = await form.trigger(names as never, { shouldFocus: true });
    setShowSummary(!ok);
    if (ok) setStep((s) => Math.min(s + 1, last));
    else focusFirstError();
  };

  const applyServerErrors = (e: unknown) => {
    if (e instanceof ApiError && e.problem.errors) {
      for (const [k, m] of Object.entries(e.problem.errors)) form.setError(`data.${k}` as never, { type: "server", message: m });
      setShowSummary(true);
      focusFirstError();
    }
    setServerError(e);
  };

  const finish = async (send: boolean) => {
    setServerError(null);
    if (!def) return;
    if (send) {
      const ok = await form.trigger();
      setShowSummary(!ok);
      if (!ok) return focusFirstError();
    } else if (!(await form.trigger("title"))) {
      setStep(0);
      return;
    }
    const v = form.getValues();
    try {
      const created = await create.mutateAsync({ categoryId, title: v.title.trim(), priority: v.priority, data: outgoing(def, v.data) });
      localStorage.removeItem(storageKey);
      if (send) {
        try {
          await transition.mutateAsync({ id: created.case.id, version: created.case.version, transition: "submit" });
        } catch {
          // El borrador existe: se abre para corregir y reenviar desde allí.
        }
      }
      navigate(`/expedientes/${created.case.id}`);
    } catch (e) {
      applyServerErrors(e);
    }
  };

  const busy = create.isPending || transition.isPending || form.formState.isValidating;
  const amount = def ? computeAmount(def, data) : null;

  return (
    <>
      <p className="eyebrow">
        <Link to="/expedientes" className="hover:underline">
          Expedientes
        </Link>{" "}
        / Nuevo
      </p>
      <h1 className="mt-1 text-3xl font-semibold">Nuevo expediente</h1>

      {recovered ? (
        <div role="region" aria-label="Borrador recuperable" className="card mt-6 flex flex-wrap items-center gap-3 border-primary-ink p-4 text-sm">
          <p className="mr-auto">
            Tienes un expediente sin terminar ({meta.data.categories.find((c) => c.id === recovered.categoryId)?.name ?? recovered.categoryId}
            {recovered.title ? `: «${recovered.title}»` : ""}), guardado {relative(recovered.savedAt)} en este navegador.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => recover(recovered)}>
            Recuperar
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={discard}>
            Descartar
          </button>
        </div>
      ) : null}

      <ol aria-label="Pasos" className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {steps.map((s, i) => (
          <li key={`${s}-${i}`} aria-current={i === step ? "step" : undefined} className={i === step ? "font-semibold" : i < step ? "text-foreground" : "text-muted-foreground"}>
            <span className="mr-1.5 inline-grid size-6 place-items-center rounded-full border border-border-strong text-xs tabular-nums">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      <form
        noValidate
        className="card mt-6 space-y-6 p-5 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < last) void next();
        }}
      >
        <ErrorSummary form={form} show={showSummary} />
        {serverError && !(serverError instanceof ApiError && serverError.problem.errors) ? <ErrorNote error={serverError} /> : null}

        {step === 0 ? (
          <div className="space-y-6">
            <fieldset>
              <legend className="text-lg font-semibold">¿Qué necesitas tramitar?</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {meta.data.categories
                  .filter((c) => c.active)
                  .map((c) => (
                    <label key={c.id} className={`card flex cursor-pointer gap-3 p-4 ${categoryId === c.id ? "border-foreground" : "hover:border-border-strong"}`}>
                      <input type="radio" name="categoria" value={c.id} checked={categoryId === c.id} onChange={() => chooseCategory(c.id)} className="mt-1 accent-[var(--color-primary-ink)]" />
                      <span>
                        <span className="block font-medium">{c.name}</span>
                        <span className="block text-sm text-muted-foreground">{c.description}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">Plazo de atención: {c.slaHours} h</span>
                      </span>
                    </label>
                  ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
              <div>
                <label htmlFor={inputId("title")} className="label">
                  Título <span aria-hidden="true" className="text-danger">*</span>
                </label>
                <input id={inputId("title")} className="input" maxLength={160} aria-invalid={form.formState.errors.title ? true : undefined} aria-describedby={form.formState.errors.title ? "title-err" : undefined} {...form.register("title")} />
                {form.formState.errors.title ? (
                  <p id="title-err" className="mt-1 text-sm text-danger">
                    {form.formState.errors.title.message}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="prioridad" className="label">
                  Prioridad
                </label>
                <select id="prioridad" className="input" {...form.register("priority")}>
                  {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : step < last ? (
          <FormSections form={form} sections={sections.slice(step - 1, step)} />
        ) : (
          <Review def={def!} values={values} categoryName={category?.name ?? ""} />
        )}

        {amount !== null && step > 0 ? (
          <p className="text-sm">
            Importe del expediente: <strong>{money(amount)}</strong>
            {amount > 5_000_000 ? <span className="text-muted-foreground"> · supera el límite del operador: lo aprobará un administrador</span> : null}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          {step > 0 ? (
            <button type="button" className="btn" onClick={() => setStep((s) => s - 1)} disabled={busy}>
              Anterior
            </button>
          ) : null}
          {step < last ? (
            <button type="submit" className="btn btn-primary" disabled={busy || !categoryId}>
              Siguiente
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void finish(true)}>
                {busy ? "Enviando…" : "Enviar a revisión"}
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => void finish(false)}>
                Guardar como borrador
              </button>
            </>
          )}
          <p aria-live="polite" className="ml-auto text-xs text-muted-foreground">
            {savedAt ? `Progreso guardado en este navegador ${relative(savedAt)}` : ""}
          </p>
        </div>
      </form>
    </>
  );
}

function Review({ def, values, categoryName }: { def: FormDef; values: CaseForm; categoryName: string }) {
  const data = values.data as FormValues;
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Revisa antes de enviar</h2>
      <DataView def={def} data={data} header={[["Tipo", categoryName], ["Título", values.title], ["Prioridad", PRIORITY_LABEL[values.priority]]]} />
    </div>
  );
}
