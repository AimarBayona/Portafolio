import { money, visibleFields, visibleSections } from "../domain/forms.js";
import type { FormDef, FormValues, RepeatValue } from "../domain/types.js";

/** Vista de sólo lectura de los datos de un expediente (también la usa el detalle). */
export function DataView({ def, data, header = [] }: { def: FormDef; data: FormValues; header?: [string, string][] }) {
  const show = (v: unknown) => (v === true ? "Sí" : v === false || v === undefined || v === null || v === "" ? "—" : String(v));
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {header.map(([k, v]) => (
        <div key={k}>
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
      {visibleSections(def, data).map((s) =>
        s.repeatable ? (
          <div key={s.id} className="sm:col-span-2">
            <dt className="text-muted-foreground">{s.title}</dt>
            <dd>
              <ul className="mt-1 space-y-1">
                {((data[s.id] as RepeatValue | undefined) ?? []).map((it, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3">
                    {s.fields.map((f) => (
                      <span key={f.key}>
                        <span className="text-muted-foreground">{f.label}:</span> {f.type === "currency" && typeof it[f.key] === "number" ? money(it[f.key] as number) : show(it[f.key])}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ) : (
          visibleFields(s, data).map((f) => (
            <div key={f.key} className={f.wide || f.type === "textarea" ? "sm:col-span-2" : ""}>
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="font-medium break-words">{f.type === "currency" && typeof data[f.key] === "number" ? money(data[f.key] as number) : show(data[f.key])}</dd>
            </div>
          ))
        ),
      )}
    </dl>
  );
}
