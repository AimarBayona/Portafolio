/* Bandeja de expedientes: vistas con totales, búsqueda y filtros en la URL, paginación por cursor. */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useCaseList, useMeta, useSession, useSummary } from "../api/hooks.js";
import { CaseViewSchema, type CaseItem, type CaseView } from "../domain/contracts.js";
import { money } from "../domain/forms.js";
import { formatDate, PRIORITY_LABEL, relative } from "../ui/format.js";
import { Empty, ErrorNote, Spinner, StatusBadge } from "../ui/kit.js";

const VIEWS: { id: CaseView; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "open", label: "Abiertos" },
  { id: "assigned", label: "Asignados a mí" },
  { id: "mine", label: "Creados por mí" },
  { id: "overdue", label: "Vencidos" },
  { id: "drafts", label: "Mis borradores" },
];

export function CasesPage() {
  const [params, setParams] = useSearchParams();
  const view = CaseViewSchema.catch("all").parse(params.get("vista") ?? "all");
  const q = params.get("q") ?? "";
  const category = params.get("categoria") ?? "";
  const [search, setSearch] = useState(q);
  const { data: session } = useSession();
  const meta = useMeta();
  const summary = useSummary();
  const list = useCaseList({ view, q: q || undefined, category: category || undefined, limit: 25 });

  // Búsqueda con espera: la URL (y la consulta) cambian cuando se deja de escribir.
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(
      () =>
        setParams(
          (p) => {
            if (search) p.set("q", search);
            else p.delete("q");
            return p;
          },
          { replace: true },
        ),
      300,
    );
    return () => clearTimeout(t);
  }, [search, q, setParams]);

  const set = (k: string, v: string) =>
    setParams((p) => {
      if (v && !(k === "vista" && v === "all")) p.set(k, v);
      else p.delete(k);
      return p;
    });

  const users = new Map(meta.data?.users.map((u) => [u.id, u.name]));
  const categories = new Map(meta.data?.categories.map((c) => [c.id, c.name]));
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total;
  const visibleViews = VIEWS.filter((v) => (v.id === "drafts" || v.id === "mine" ? session?.permissions.includes("case.create") : v.id === "assigned" ? session?.permissions.includes("case.transition") : true));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Bandeja</p>
          <h1 className="mt-1 text-3xl font-semibold">Expedientes</h1>
        </div>
        {session?.permissions.includes("case.create") ? (
          <Link to="/expedientes/nuevo" className="btn btn-primary">
            Nuevo expediente
          </Link>
        ) : null}
      </div>

      <nav aria-label="Vistas" className="mt-6 -mx-4 overflow-x-auto px-4">
        <ul className="flex min-w-max gap-1 border-b border-border">
          {visibleViews.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                aria-current={view === v.id ? "page" : undefined}
                onClick={() => set("vista", v.id)}
                className={`-mb-px border-b-2 px-3 py-2 text-sm ${view === v.id ? "border-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {v.label}
                {summary.data ? <span className="ml-1.5 rounded-full bg-surface-2 px-1.5 text-xs tabular-nums">{summary.data[v.id]}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_16rem]">
        <div>
          <label htmlFor="buscar" className="sr-only">
            Buscar por título o código
          </label>
          <input id="buscar" type="search" className="input" placeholder="Buscar por título o código (EXP-00012)" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div>
          <label htmlFor="categoria" className="sr-only">
            Categoría
          </label>
          <select id="categoria" className="input" value={category} onChange={(e) => set("categoria", e.target.value)}>
            <option value="">Todas las categorías</option>
            {meta.data?.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="mt-4 text-sm text-muted-foreground">
        {total !== undefined ? `${total} ${total === 1 ? "expediente" : "expedientes"}` : ""}
        {list.isFetching && !list.isFetchingNextPage && list.data ? " · actualizando…" : ""}
      </p>

      {list.isPending ? <Spinner /> : null}
      {list.error && !list.data ? <ErrorNote error={list.error} onRetry={() => void list.refetch()} /> : null}
      {list.data && items.length === 0 ? <Empty title="No hay expedientes en esta vista">Prueba con otra vista o cambia la búsqueda.</Empty> : null}

      {items.length > 0 ? (
        <>
          {/* Escritorio: tabla. Móvil: tarjetas con la misma información. */}
          <div className="card mt-3 hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">Expedientes de la vista actual</caption>
              <thead className="bg-surface-2 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Expediente</th>
                  <th scope="col" className="px-4 py-2 font-medium">Estado</th>
                  <th scope="col" className="px-4 py-2 font-medium">Responsable</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Importe</th>
                  <th scope="col" className="px-4 py-2 font-medium">Actualizado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-t border-border hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link to={`/expedientes/${c.id}`} className="font-medium hover:underline">
                        {c.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-mono">{c.id}</span> · {categories.get(c.categoryId)} · Prioridad {PRIORITY_LABEL[c.priority].toLowerCase()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                      {c.overdue ? <Overdue /> : null}
                    </td>
                    <td className="px-4 py-3">{c.assigneeId ? users.get(c.assigneeId) : <span className="text-muted-foreground">Sin asignar</span>}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.amount !== null ? money(c.amount) : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground" title={formatDate(c.updatedAt)}>
                      {relative(c.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 space-y-2 md:hidden">
            {items.map((c) => (
              <MobileItem key={c.id} c={c} assignee={c.assigneeId ? users.get(c.assigneeId) : undefined} category={categories.get(c.categoryId)} />
            ))}
          </ul>
        </>
      ) : null}

      {list.hasNextPage ? (
        <div className="mt-4 flex justify-center">
          <button type="button" className="btn" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
            {list.isFetchingNextPage ? "Cargando…" : "Cargar más"}
          </button>
        </div>
      ) : null}
    </>
  );
}

function Overdue() {
  return <span className="ml-1.5 inline-flex rounded-full bg-danger-surface px-2 py-0.5 text-xs font-medium text-danger">Vencido</span>;
}

function MobileItem({ c, assignee, category }: { c: CaseItem; assignee: string | undefined; category: string | undefined }) {
  return (
    <li className="card p-4">
      <Link to={`/expedientes/${c.id}`} className="font-medium hover:underline">
        {c.title}
      </Link>
      <p className="mt-1 text-xs text-muted-foreground">
        <span className="font-mono">{c.id}</span> · {category}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <StatusBadge status={c.status} />
        {c.overdue ? <Overdue /> : null}
        <span className="text-muted-foreground">{assignee ?? "Sin asignar"}</span>
        {c.amount !== null ? <span className="ml-auto tabular-nums">{money(c.amount)}</span> : null}
      </div>
    </li>
  );
}
