"use client";

import { useId, useRef, useState, type FormEvent } from "react";

/* ==========================================================================
   Mini SDK de formularios (demostración propia, no es un SDK corporativo).
   Contrato pequeño y tipado, estados explícitos, accesible por defecto y
   eventos hacia el consumidor en lugar de efectos ocultos.
   ========================================================================== */

export type SdkField = {
  name: string;
  label: string;
  kind: "text" | "email" | "select" | "textarea";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  options?: readonly string[];
  hint?: string;
};

export type SdkValues = Record<string, string>;
export type SdkStatus = "idle" | "submitting" | "success" | "error";

export type SdkEvent =
  | { type: "change"; field: string }
  | { type: "blur"; field: string }
  | { type: "validate"; valid: boolean; errors: number }
  | { type: "submit" }
  | { type: "success" }
  | { type: "error"; message: string }
  | { type: "reset" };

export type SdkFormProps = {
  fields: readonly SdkField[];
  /** Cuándo se valida cada campo. */
  validateOn?: "change" | "blur" | "submit";
  size?: "sm" | "md";
  disabled?: boolean;
  submitLabel?: string;
  /** El consumidor decide qué hacer con los datos; un rechazo se muestra como error recuperable. */
  onSubmit: (values: SdkValues) => Promise<void>;
  /** Telemetría, analítica o depuración: el SDK no impone ninguna. */
  onEvent?: (event: SdkEvent) => void;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateField(f: SdkField, value: string): string | null {
  const v = value.trim();
  if (f.required && !v) return `${f.label} es obligatorio.`;
  if (!v) return null;
  if (f.kind === "email" && !EMAIL.test(v)) return "Escribe un correo con el formato nombre@dominio.com.";
  if (f.minLength && v.length < f.minLength) return `Mínimo ${f.minLength} caracteres.`;
  if (f.maxLength && v.length > f.maxLength) return `Máximo ${f.maxLength} caracteres.`;
  return null;
}

export function SdkForm({ fields, validateOn = "blur", size = "md", disabled = false, submitLabel = "Enviar", onSubmit, onEvent }: SdkFormProps) {
  const empty = () => Object.fromEntries(fields.map((f) => [f.name, ""])) as SdkValues;
  const [values, setValues] = useState<SdkValues>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<SdkStatus>("idle");
  const [message, setMessage] = useState("");
  const summary = useRef<HTMLDivElement>(null);
  const uid = useId();

  const check = (name: string, value: string) => {
    const f = fields.find((x) => x.name === name);
    if (!f) return;
    const err = validateField(f, value);
    setErrors((prev) => {
      const next = { ...prev };
      if (err) next[name] = err;
      else delete next[name];
      return next;
    });
  };

  const change = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    onEvent?.({ type: "change", field: name });
    if (validateOn === "change" || errors[name]) check(name, value);
  };

  const blur = (name: string) => {
    onEvent?.({ type: "blur", field: name });
    if (validateOn === "blur") check(name, values[name] ?? "");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "submitting") return;
    onEvent?.({ type: "submit" });
    const all: Record<string, string> = {};
    for (const f of fields) {
      const err = validateField(f, values[f.name] ?? "");
      if (err) all[f.name] = err;
    }
    setErrors(all);
    const count = Object.keys(all).length;
    onEvent?.({ type: "validate", valid: count === 0, errors: count });
    if (count) {
      setStatus("idle");
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setStatus("submitting");
    setMessage("");
    try {
      await onSubmit(values);
      setStatus("success");
      setMessage("Solicitud enviada.");
      onEvent?.({ type: "success" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo enviar.";
      setStatus("error");
      setMessage(msg);
      onEvent?.({ type: "error", message: msg });
    }
  };

  const reset = () => {
    setValues(empty());
    setErrors({});
    setStatus("idle");
    setMessage("");
    onEvent?.({ type: "reset" });
  };

  const busy = status === "submitting";
  const off = disabled || busy;
  const errorList = fields.filter((f) => errors[f.name]);
  const control = `w-full rounded-md border bg-surface text-foreground outline-none transition-colors focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-60 ${
    size === "sm" ? "min-h-10 px-2.5 text-sm" : "min-h-11 px-3 text-[0.9375rem]"
  }`;

  return (
    <form noValidate onSubmit={submit} aria-busy={busy} className={`grid ${size === "sm" ? "gap-3" : "gap-4"}`}>
      {errorList.length ? (
        <div
          ref={summary}
          tabIndex={-1}
          role="alert"
          className="rounded-md border border-danger/50 bg-danger-surface p-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-danger"
        >
          <p className="font-semibold">Revisa {errorList.length === 1 ? "un campo" : `${errorList.length} campos`}:</p>
          <ul className="mt-1 grid gap-0.5">
            {errorList.map((f) => (
              <li key={f.name}>
                <a href={`#${uid}-${f.name}`} className="underline underline-offset-2">
                  {errors[f.name]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {fields.map((f) => {
        const id = `${uid}-${f.name}`;
        const err = errors[f.name];
        const describedBy = [f.hint ? `${id}-hint` : "", err ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
        const common = {
          id,
          name: f.name,
          value: values[f.name] ?? "",
          disabled: off,
          required: f.required,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": describedBy,
          onBlur: () => blur(f.name),
          className: `${control} ${err ? "border-danger" : "border-border-strong"}`,
        } as const;
        return (
          <div key={f.name} className="grid gap-1.5">
            <label htmlFor={id} className="text-sm font-medium text-foreground">
              {f.label}
              {f.required ? (
                <span aria-hidden="true" className="text-danger">
                  {" "}
                  *
                </span>
              ) : (
                <span className="font-normal text-muted-foreground"> (opcional)</span>
              )}
            </label>
            {f.kind === "select" ? (
              <select {...common} onChange={(e) => change(f.name, e.target.value)}>
                <option value="">Selecciona…</option>
                {f.options?.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.kind === "textarea" ? (
              <textarea {...common} rows={3} onChange={(e) => change(f.name, e.target.value)} className={`${common.className} py-2`} />
            ) : (
              <input {...common} type={f.kind} autoComplete={f.kind === "email" ? "email" : "off"} onChange={(e) => change(f.name, e.target.value)} />
            )}
            {f.hint ? (
              <p id={`${id}-hint`} className="text-xs text-muted-foreground">
                {f.hint}
              </p>
            ) : null}
            {err ? (
              <p id={`${id}-err`} className="text-xs font-medium text-foreground before:mr-1 before:text-danger before:content-['●']">
                {err}
              </p>
            ) : null}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={off}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-inverse px-5 text-sm font-medium text-inverse-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" /> : null}
          {busy ? "Enviando…" : status === "error" ? "Reintentar" : submitLabel}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={busy}
          className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60"
        >
          Limpiar
        </button>
        <p role="status" className={`text-sm ${status === "error" ? "font-medium text-foreground" : status === "success" ? "font-medium text-foreground" : "text-muted-foreground"}`}>
          {message}
        </p>
      </div>
    </form>
  );
}
