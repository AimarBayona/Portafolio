import type { CaseRecord, Permission, Role, User } from "./types";

export type RolePermissions = Record<Role, Permission[]>;

export const ROLE_LABEL: Record<Role, string> = { requester: "Solicitante", analyst: "Analista", supervisor: "Supervisor", admin: "Administrador" };

export const PERMISSION_LABEL: Record<Permission, string> = {
  "case.create": "Crear solicitudes",
  "case.viewAll": "Ver todos los expedientes",
  "case.review": "Revisar expedientes",
  "case.decide": "Aprobar o rechazar",
  "case.close": "Cerrar expedientes",
  "case.assign": "Reasignar expedientes",
  "admin.users": "Administrar usuarios",
  "admin.catalog": "Administrar catálogos",
  "admin.roles": "Administrar roles y permisos",
  "audit.view": "Consultar auditoría",
};

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABEL) as Permission[];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissions = {
  requester: ["case.create"],
  analyst: ["case.create", "case.viewAll", "case.review", "case.close"],
  supervisor: ["case.create", "case.viewAll", "case.review", "case.decide", "case.close", "case.assign", "audit.view"],
  admin: [...ALL_PERMISSIONS],
};

/** Permisos que el rol administrador nunca pierde: evita dejar el sistema sin nadie que pueda administrarlo. */
export const LOCKED: Partial<Record<Role, Permission[]>> = { admin: ["admin.roles"] };

export function can(user: User | null, permission: Permission, perms: RolePermissions): boolean {
  if (!user || !user.active) return false;
  return perms[user.role].includes(permission);
}

/** Visibilidad de un expediente: los solicitantes sólo ven los suyos (los borradores ajenos nunca). */
export function canView(user: User, c: CaseRecord, perms: RolePermissions): boolean {
  if (c.requesterId === user.id) return true;
  if (c.status === "draft") return false;
  return can(user, "case.viewAll", perms);
}

/** Edición de datos: sólo quien solicita, mientras sea borrador o le hayan pedido información. */
export function canEditData(user: User, c: CaseRecord): boolean {
  return c.requesterId === user.id && (c.status === "draft" || c.status === "info_requested");
}
