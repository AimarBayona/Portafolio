/* Marco de la aplicación: sesión obligatoria, navegación, persona activa y estado del espacio. */
import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useRouteError } from "react-router";
import { errorMessage } from "../api/client.js";
import { useEndSession, usePersonas, useResetWorkspace, useSession, useStartSession, useUsage } from "../api/hooks.js";
import { ROLE_LABEL } from "../domain/permissions.js";
import { relative } from "../ui/format.js";
import { RoleBadge, Spinner } from "../ui/kit.js";
import { ThemeToggle } from "./theme.js";

export function RequireSession() {
  const { data: session, isPending, error } = useSession();
  const location = useLocation();
  if (isPending) return <Spinner label="Comprobando sesión…" />;
  if (error) return <RootError error={error} />;
  if (!session) return <Navigate to="/" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

const nav = ({ isActive }: { isActive: boolean }) => `rounded-sm px-3 py-2 text-sm font-medium ${isActive ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground"}`;

export function Shell() {
  const { data: session } = useSession();
  const location = useLocation();
  // Al cambiar de pantalla, el foco pasa al título: los lectores de pantalla lo anuncian. Las rutas
  // se cargan bajo demanda, así que se espera al siguiente fotograma con el contenido montado.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const h = document.querySelector("main h1");
      if (h instanceof HTMLElement) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [location.pathname]);
  if (!session) return null;
  const isAdmin = session.permissions.includes("audit.read");
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:rounded-sm focus:bg-surface focus:p-2">
        Saltar al contenido
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link to="/expedientes" className="flex items-baseline gap-2">
            <span className="font-display text-2xl leading-none">ATLAS</span>
            <span className="hidden text-xs text-muted-foreground sm:inline">Grupo Aster · demostración</span>
          </Link>
          <nav aria-label="Principal" className="flex flex-wrap gap-1">
            <NavLink to="/expedientes" end className={nav}>
              Expedientes
            </NavLink>
            {session.permissions.includes("case.create") ? (
              <NavLink to="/expedientes/nuevo" className={nav}>
                Nuevo expediente
              </NavLink>
            ) : null}
            {isAdmin ? (
              <NavLink to="/auditoria" className={nav}>
                Auditoría
              </NavLink>
            ) : null}
          </nav>
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
            <ThemeToggle />
            <PersonaMenu />
          </div>
        </div>
      </header>
      <WorkspaceBar />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

function PersonaMenu() {
  const { data: session } = useSession();
  const personas = usePersonas();
  const start = useStartSession();
  const end = useEndSession();
  const navigate = useNavigate();
  if (!session) return null;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor="persona" className="sr-only">
        Cambiar de persona
      </label>
      <select
        id="persona"
        className="input min-h-9 w-auto max-w-44 py-1 sm:max-w-none"
        value={session.user.id}
        disabled={start.isPending || !personas.data}
        onChange={(e) => start.mutate({ userId: e.target.value }, { onSuccess: () => navigate("/expedientes") })}
      >
        {(personas.data ?? [session.user]).map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {ROLE_LABEL[p.role]}
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => end.mutate(undefined, { onSuccess: () => navigate("/") })}>
        Salir
      </button>
    </div>
  );
}

function WorkspaceBar() {
  const { data: session } = useSession();
  const usage = useUsage();
  const reset = useResetWorkspace();
  const [confirming, setConfirming] = useState(false);
  if (!session) return null;
  const canReset = session.permissions.includes("workspace.reset");
  const pct = usage.data ? Math.min(100, Math.round((usage.data.bytes / usage.data.quota) * 100)) : null;
  return (
    <div className="border-b border-border bg-surface-2/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-xs text-muted-foreground">
        <span>
          Actúas como <strong className="text-foreground">{session.user.name}</strong> <RoleBadge role={session.user.role} label={ROLE_LABEL[session.user.role]} />
        </span>
        <span>
          Espacio privado <span className="font-mono">{session.workspace.id}</span> · caduca {relative(session.workspace.expiresAt)}
        </span>
        {pct !== null ? <span>Uso {pct} %</span> : null}
        {canReset ? (
          confirming ? (
            <span className="ml-auto flex items-center gap-2">
              ¿Restablecer todos los datos del espacio?
              <button type="button" className="btn btn-danger btn-sm" disabled={reset.isPending} onClick={() => reset.mutate(undefined, { onSettled: () => setConfirming(false) })}>
                Restablecer
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => setConfirming(true)}>
              Restablecer datos
            </button>
          )
        ) : null}
        {reset.error ? <span className="text-danger">{errorMessage(reset.error)}</span> : null}
      </div>
    </div>
  );
}

export function RootError({ error: given }: { error?: unknown }) {
  const routeError = useRouteError();
  const error = given ?? routeError;
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="mt-2 text-muted-foreground">{errorMessage(error)}</p>
      <Link to="/" className="btn mt-6">
        Volver al inicio
      </Link>
    </main>
  );
}
