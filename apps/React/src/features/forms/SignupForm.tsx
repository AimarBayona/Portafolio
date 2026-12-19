import { useMemo, useState, type ReactNode } from "react";
import { useHost } from "../../host/context";
import { Button } from "../../shared/ui/Button";
import { JsonView, Panel, Segmented, Switch } from "../../shared/ui/Controls";
import { DemoFrame } from "../../shared/ui/DemoFrame";
import { ACCOUNT_TYPES, buildSignupSchema, checkEmailAvailable, COUNTRIES, COUNTRY_LABEL, INITIAL_VALUES, REGIONS, STEPS, type Country, type SignupField, type SignupValues } from "./signup";
import { useForm, type AsyncStatus, type ValidationMode } from "./useForm";
import formSrc from "./SignupForm.tsx?raw";
import hookSrc from "./useForm.ts?raw";
import schemaSrc from "./schema.ts?raw";
import signupSrc from "./signup.ts?raw";

const input =
  "mt-1 min-h-11 w-full rounded-md border bg-surface px-3 text-foreground placeholder:text-subtle-foreground aria-[invalid=true]:border-danger border-border-strong";

type FieldProps = { label: string; hint?: string; error?: string; id: string; async?: AsyncStatus; children: ReactNode };

/** Envoltorio de campo: etiqueta, pista y error enlazados por id (aria-describedby). */
function Field({ label, hint, error, id, async, children }: FieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {async === "validating" ? <p className="mt-1 text-xs text-muted-foreground">Comprobando disponibilidad (simulada)…</p> : null}
      {async === "valid" && !error ? <p className="mt-1 text-xs text-success">Disponible (validación simulada)</p> : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SignupForm() {
  const { reportInteraction } = useHost();
  const [mode, setMode] = useState<ValidationMode>("blur");
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [step, setStep] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [submitted, setSubmitted] = useState<unknown>(null);
  const [checking, setChecking] = useState(false);

  const schema = useMemo(() => buildSignupSchema({ phoneRequired }), [phoneRequired]);
  const form = useForm({
    schema,
    initialValues: INITIAL_VALUES,
    mode,
    asyncValidators: { email: checkEmailAvailable },
  });
  const { values, errors } = form;
  const current = STEPS[step]!;
  const isCompany = values.accountType === "empresa";
  const regions = REGIONS[values.country as Country] ?? [];

  const visibleFields = current.fields.filter((f) => isCompany || (f !== "company" && f !== "teamSize"));

  const next = async () => {
    if (checking) return;
    setChecking(true);
    const failing = await form.validateFields(visibleFields).finally(() => setChecking(false));
    if (failing.length > 0) {
      const first = failing[0] as SignupField;
      setAnnounce(`${failing.length} campo(s) con error o pendientes de validación en el paso ${step + 1}. Foco en el primero.`);
      form.focusField(first);
      reportInteraction("form-step-blocked", `paso ${step + 1}: ${failing.join(", ")}`);
      return;
    }
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      setAnnounce(`Paso ${step + 2} de ${STEPS.length}: ${STEPS[step + 1]!.title}`);
      return;
    }
    const result = schema.validate(values);
    if (result.ok) {
      const { password: _p, confirm: _c, ...safe } = result.value;
      void _p;
      void _c;
      setSubmitted(safe);
      setAnnounce("Formulario válido. No se ha enviado a ningún servidor.");
      reportInteraction("form-submit", "válido (sin envío)");
    }
  };

  const restart = () => {
    form.reset();
    setStep(0);
    setSubmitted(null);
    setAnnounce("Formulario reiniciado.");
  };

  const preview = (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented<ValidationMode>
          label="Validar al"
          value={mode}
          onChange={setMode}
          options={[
            { value: "change", label: "escribir" },
            { value: "blur", label: "salir del campo" },
            { value: "submit", label: "avanzar" },
          ]}
        />
        <Switch label="Teléfono obligatorio" hint="Reconstruye el esquema" checked={phoneRequired} onChange={setPhoneRequired} />
      </div>

      <ol className="flex flex-wrap gap-2 text-xs" aria-label="Pasos">
        {STEPS.map((st, i) => (
          <li
            key={st.title}
            aria-current={i === step ? "step" : undefined}
            className={`rounded-full border px-3 py-1 ${i === step ? "border-surface-inverse bg-surface-inverse text-inverse-foreground" : i < step ? "border-border-strong text-foreground" : "border-border text-muted-foreground"}`}
          >
            {i + 1}. {st.title}
          </li>
        ))}
      </ol>

      <p aria-live="polite" role="status" className="pf-sr-only">
        {announce}
      </p>

      {submitted ? (
        <div role="status" className="grid gap-3 rounded-md bg-success-surface p-4 text-sm">
          <p className="font-medium text-success">Datos válidos (no se envían a ningún servidor)</p>
          <JsonView label="Valores validados" value={submitted} />
          <div>
            <Button variant="outline" onClick={restart}>
              Empezar de nuevo
            </Button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void next();
          }}
          className="grid gap-4"
        >
          <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold text-foreground">{current.title}</legend>
            {step === 0 ? (
              <>
                <Field label="Correo" id={form.fieldId("email")} hint="Prueba ocupado@ejemplo.com" error={errors.email} async={form.asyncStatus.email}>
                  <input {...form.field("email", true)} type="email" autoComplete="email" value={values.email} className={input} />
                </Field>
                <div className="hidden sm:block" />
                <Field label="Contraseña" id={form.fieldId("password")} hint="8+ caracteres, letras y números" error={errors.password}>
                  <input {...form.field("password", true)} type="password" autoComplete="new-password" value={values.password} className={input} />
                </Field>
                <Field label="Repetir contraseña" id={form.fieldId("confirm")} error={errors.confirm}>
                  <input {...form.field("confirm")} type="password" autoComplete="new-password" value={values.confirm} className={input} />
                </Field>
              </>
            ) : null}
            {step === 1 ? (
              <>
                <Field label="Nombre completo" id={form.fieldId("fullName")} error={errors.fullName}>
                  <input {...form.field("fullName")} autoComplete="name" value={values.fullName} className={input} />
                </Field>
                <Field label="Tipo de cuenta" id={form.fieldId("accountType")} hint="“empresa” añade campos dependientes" error={errors.accountType}>
                  <select {...form.field("accountType", true)} value={values.accountType} className={input}>
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
                {isCompany ? (
                  <>
                    <Field label="Empresa" id={form.fieldId("company")} error={errors.company}>
                      <input {...form.field("company")} autoComplete="organization" value={values.company} className={input} />
                    </Field>
                    <Field label="Personas en el equipo" id={form.fieldId("teamSize")} error={errors.teamSize}>
                      <input {...form.field("teamSize")} inputMode="numeric" value={values.teamSize} className={input} />
                    </Field>
                  </>
                ) : null}
                <Field label="País" id={form.fieldId("country")} error={errors.country}>
                  <select
                    {...form.field("country")}
                    // Campo dependiente: cambiar de país invalida la región elegida.
                    onChange={(e) => form.setValue("country", e.target.value, { region: "" })}
                    value={values.country}
                    className={input}
                  >
                    <option value="">Selecciona…</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {COUNTRY_LABEL[c]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Región" id={form.fieldId("region")} hint={values.country ? undefined : "Elige primero un país"} error={errors.region}>
                  <select {...form.field("region", !values.country)} value={values.region} disabled={!values.country} className={input}>
                    <option value="">Selecciona…</option>
                    {regions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={`Teléfono${phoneRequired ? "" : " (opcional)"}`} id={form.fieldId("phone")} error={errors.phone}>
                  <input {...form.field("phone")} type="tel" autoComplete="tel" value={values.phone} className={input} />
                </Field>
              </>
            ) : null}
            {step === 2 ? (
              <div className="grid gap-3 sm:col-span-2">
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Correo</dt>
                  <dd className="break-all text-foreground">{values.email}</dd>
                  <dt className="text-muted-foreground">Nombre</dt>
                  <dd className="text-foreground">{values.fullName}</dd>
                  <dt className="text-muted-foreground">Cuenta</dt>
                  <dd className="text-foreground">{isCompany ? `empresa · ${values.company} (${values.teamSize})` : "persona"}</dd>
                  <dt className="text-muted-foreground">Ubicación</dt>
                  <dd className="text-foreground">
                    {values.region}, {COUNTRY_LABEL[values.country as Country] ?? ""}
                  </dd>
                </dl>
                <div>
                  <div className="flex min-h-10 items-start gap-2">
                    <input {...form.field("terms")} type="checkbox" checked={values.terms} className="mt-1 size-4 accent-[var(--color-brand-ink)]" />
                    <label htmlFor={form.fieldId("terms")} className="text-sm text-foreground">
                      Acepto que es un formulario de demostración y que no se guarda nada
                    </label>
                  </div>
                  {errors.terms ? (
                    <p id={`${form.fieldId("terms")}-error`} className="text-xs font-medium text-danger">
                      {errors.terms}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Anterior
            </Button>
            <Button type="submit" disabled={checking} aria-busy={checking || undefined}>
              {checking ? "Comprobando…" : step === STEPS.length - 1 ? "Validar y terminar" : "Siguiente"}
            </Button>
            <Button variant="outline" onClick={restart}>
              Reiniciar
            </Button>
          </div>
        </form>
      )}
    </div>
  );

  const masked: SignupValues = { ...values, password: "•".repeat(values.password.length), confirm: "•".repeat(values.confirm.length) };

  return (
    <DemoFrame
      id="signup-form"
      title="Formulario por pasos con esquema tipado"
      summary="Cambia el momento de validación o la obligatoriedad del teléfono y observa errores, touched y dirty en el inspector. La comprobación del correo es simulada (600 ms, sin red)."
      preview={preview}
      inspector={
        <>
          <Panel title="values">
            <JsonView label="Valores actuales" value={masked} />
          </Panel>
          <Panel title="errors">
            <JsonView label="Errores actuales" value={errors} />
          </Panel>
          <Panel tour="form-state" title="touched · dirty · async">
            <JsonView label="Metadatos del formulario" value={{ step: step + 1, mode, touched: Object.keys(form.touched), dirty: form.dirty, async: form.asyncStatus }} />
          </Panel>
        </>
      }
      sources={[
        { path: "features/forms/schema.ts", code: schemaSrc },
        { path: "features/forms/signup.ts", code: signupSrc },
        { path: "features/forms/useForm.ts", code: hookSrc },
        { path: "features/forms/SignupForm.tsx", code: formSrc },
      ]}
      decision={{
        problem: "Reglas de validación repartidas por los componentes se duplican, divergen del tipo de los datos y dificultan probar los casos dependientes.",
        decision: "Un esquema declarativo con inferencia de tipos como única fuente de verdad, y un hook que gestiona cuándo validar y el estado de cada campo.",
        tradeoffs: [
          "Validador propio: menos reglas y mensajes que una librería madura",
          "Las reglas entre campos (refine) se evalúan con todos los valores en cada validación",
          "La validación remota necesita debounce y cancelación para no aplicar respuestas obsoletas",
        ],
      }}
    />
  );
}
