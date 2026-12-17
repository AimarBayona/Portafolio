/* Entrada a la demostración: se elige una persona ficticia. No es autenticación real. */
import { Navigate, useNavigate } from "react-router";
import { errorMessage } from "../api/client.js";
import { usePersonas, useSession, useStartSession } from "../api/hooks.js";
import { ROLE_LABEL } from "../domain/permissions.js";
import type { Role } from "../domain/types.js";
import { RoleBadge, Spinner } from "../ui/kit.js";

const ROLE_SCOPE: Record<Role, string> = {
  admin: "Todo: asigna, aprueba sin límite, consulta la auditoría y restablece los datos.",
  operator: "Crea y gestiona expedientes. Aprueba hasta $5.000.000, nunca los que creó.",
  viewer: "Sólo consulta. No puede crear, asignar ni cambiar estados.",
};

export function EntryPage() {
  const session = useSession();
  const personas = usePersonas();
  const start = useStartSession();
  const navigate = useNavigate();
  if (session.data) return <Navigate to="/expedientes" replace />;
  return (
    <main id="main" className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:py-20">
        <p className="eyebrow">Demostración · datos ficticios</p>
        <h1 className="mt-3 font-display text-5xl leading-none sm:text-6xl">ATLAS</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Gestión de expedientes de Grupo Aster, una empresa ficticia: solicitudes con formulario dinámico, asignación, flujo de aprobación con reglas de negocio e historial auditable.
        </p>

        <section aria-labelledby="como" className="card mt-8 p-5 text-sm">
          <h2 id="como" className="font-semibold">
            Cómo funciona
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Al entrar se crea un espacio privado con su propia copia de los datos. Nadie más lo ve y caduca a las 24 horas.</li>
            <li>Las personas son actores simulados para probar permisos: elegir una no es un inicio de sesión real.</li>
            <li>Puedes cambiar de persona sin perder lo que hiciste en tu espacio.</li>
          </ul>
        </section>

        <h2 className="mt-10 text-xl font-semibold">Elige con quién entrar</h2>
        {personas.isPending ? <Spinner /> : null}
        {start.error ? (
          <p role="alert" className="mt-4 rounded-md border border-danger bg-danger-surface p-3 text-sm text-danger">
            {errorMessage(start.error)}
          </p>
        ) : null}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {personas.data?.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="card flex h-full w-full flex-col items-start gap-2 p-5 text-left transition-colors hover:border-border-strong disabled:opacity-60"
                disabled={start.isPending}
                onClick={() => start.mutate({ userId: p.id }, { onSuccess: () => navigate("/expedientes") })}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="font-semibold">{p.name}</span>
                  <RoleBadge role={p.role} label={ROLE_LABEL[p.role]} />
                </span>
                <span className="text-xs text-muted-foreground">{p.team}</span>
                <span className="text-sm text-muted-foreground">{ROLE_SCOPE[p.role]}</span>
              </button>
            </li>
          ))}
        </ul>
        {start.isPending ? <Spinner label="Preparando tu espacio…" /> : null}
      </div>
    </main>
  );
}
