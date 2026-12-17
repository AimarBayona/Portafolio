/* Estado del servidor con TanStack Query: caché por clave, invalidación tras cada mutación y
   reintentos sólo para fallos transitorios. */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuditPage, CaseDetail, CaseListQuery, CasePage, CaseSummary, Meta, Persona, SessionInfo, Usage } from "../domain/contracts.js";
import type { FormValues, Priority } from "../domain/types.js";
import type { TransitionId } from "../domain/workflow.js";
import { api, ApiError } from "./client.js";

export const keys = {
  session: ["session"] as const,
  personas: ["personas"] as const,
  meta: ["meta"] as const,
  usage: ["usage"] as const,
  summary: ["cases", "summary"] as const,
  list: (q: CaseListQuery) => ["cases", "list", q] as const,
  detail: (id: string) => ["cases", "detail", id] as const,
  audit: ["audit"] as const,
};

export const retry = (count: number, e: unknown) => count < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500);

export const useSession = () => useQuery({ queryKey: keys.session, queryFn: () => api<{ session: SessionInfo | null }>("/session").then((r) => r.session), staleTime: 60_000 });
export const usePersonas = () => useQuery({ queryKey: keys.personas, queryFn: () => api<{ personas: Persona[] }>("/personas").then((r) => r.personas), staleTime: Infinity });
export const useMeta = () => useQuery({ queryKey: keys.meta, queryFn: () => api<Meta>("/meta"), staleTime: 5 * 60_000 });
export const useUsage = () => useQuery({ queryKey: keys.usage, queryFn: () => api<Usage>("/usage") });
export const useSummary = () => useQuery({ queryKey: keys.summary, queryFn: () => api<CaseSummary>("/cases/summary") });

export function useCaseList(q: CaseListQuery) {
  return useInfiniteQuery({
    queryKey: keys.list(q),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
      if (pageParam) p.set("cursor", pageParam);
      return api<CasePage>(`/cases?${p}`, { signal });
    },
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: (prev) => prev,
  });
}

export const useCase = (id: string) => useQuery({ queryKey: keys.detail(id), queryFn: ({ signal }) => api<CaseDetail>(`/cases/${encodeURIComponent(id)}`, { signal }) });

export function useAudit() {
  return useInfiniteQuery({
    queryKey: keys.audit,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api<AuditPage>(`/audit${pageParam ? `?cursor=${pageParam}` : ""}`),
    getNextPageParam: (last) => last.nextCursor,
  });
}

/** Tras cualquier escritura: el detalle se fija con la respuesta y las listas se invalidan. */
function useCaseWrite<V>(fn: (v: V) => Promise<CaseDetail>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(keys.detail(d.case.id), d);
      void qc.invalidateQueries({ queryKey: ["cases", "list"] });
      void qc.invalidateQueries({ queryKey: keys.summary });
      void qc.invalidateQueries({ queryKey: keys.audit });
      void qc.invalidateQueries({ queryKey: keys.usage });
    },
    onError: (e) => {
      // Versión desactualizada: se recarga el detalle para mostrar la vigente.
      if (e instanceof ApiError && e.status === 412) void qc.invalidateQueries({ queryKey: ["cases", "detail"] });
    },
  });
}

export type NewCase = { categoryId: string; title: string; priority: Priority; data: FormValues };

export const useCreateCase = () => useCaseWrite((v: NewCase) => api<CaseDetail>("/cases", { method: "POST", body: v }));
export const usePatchCase = () => useCaseWrite((v: { id: string; version: number; title?: string; priority?: Priority; data?: FormValues }) => api<CaseDetail>(`/cases/${v.id}`, { method: "PATCH", version: v.version, body: { title: v.title, priority: v.priority, data: v.data } }));
export const useTransition = () => useCaseWrite((v: { id: string; version: number; transition: TransitionId; comment?: string }) => api<CaseDetail>(`/cases/${v.id}/transitions`, { method: "POST", version: v.version, body: { transition: v.transition, comment: v.comment ?? "" } }));
export const useAssign = () => useCaseWrite((v: { id: string; version: number; assigneeId: string | null }) => api<CaseDetail>(`/cases/${v.id}/assignee`, { method: "PUT", version: v.version, body: { assigneeId: v.assigneeId } }));
export const useComment = () => useCaseWrite((v: { id: string; message: string }) => api<CaseDetail>(`/cases/${v.id}/comments`, { method: "POST", body: { message: v.message } }));

export function useStartSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { userId: string; newWorkspace?: boolean }) => api<{ ok: true }>("/session", { method: "POST", body: v }),
    // Otra persona ve otros datos: se descarta toda la caché.
    onSuccess: async () => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "personas" });
      await qc.invalidateQueries({ queryKey: keys.session });
    },
  });
}

export function useEndSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/session", { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "personas" });
      qc.setQueryData(keys.session, null);
    },
  });
}

export function useResetWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/workspace/reset", { method: "POST", body: {} }),
    onSuccess: () => qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "personas" && q.queryKey[0] !== "session" }),
  });
}

/** Validación asíncrona usada por el formulario dinámico. */
export const checkSupplierTaxId = (value: string) => api<{ available: boolean; message: string | null }>(`/validate/supplier-tax-id?value=${encodeURIComponent(value)}`);
