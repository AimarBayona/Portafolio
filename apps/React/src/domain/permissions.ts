import type { CaseRecord, Permission, Role, User } from "./types.js";

export type RolePermissions = Record<Role, Permission[]>;

export const ROLE_LABEL: Record<Role, string> = { admin: "Administrador", operator: "Operador", viewer: "Consulta" };

export const PERMISSION_LABEL: Record<Permission, string> = {
  "case.read": "Consultar expedientes",
  "case.create": "Crear expedientes",
  "case.edit": "Editar datos de expedientes propios",
  "case.assign": "Asignar responsables",
  "case.transition": "Gestionar el flujo de expedientes",
  "case.approve": "Aprobar o rechazar",
  "audit.read": "Consultar la auditoría",
  "admin.users": "Administrar usuarios",
  "admin.roles": "Administrar roles y permisos",
  "admin.catalog": "Administrar catálogos",
  "workspace.reset": "Restablecer los datos de demostración",
};

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABEL) as Permission[];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissions = {
  viewer: ["case.read"],
  operator: ["case.read", "case.create", "case.edit", "case.assign", "case.transition", "case.approve"],
  admin: [...ALL_PERMISSIONS],
};

/** Límite de aprobación del operador; por encima sólo aprueba un administrador. */
export const OPERATOR_APPROVAL_LIMIT = 5_000_000;

export function can(user: Pick<User, "role" | "active"> | null, permission: Permission, perms: RolePermissions): boolean {
  if (!user || !user.active) return false;
  return perms[user.role].includes(permission);
}

/** Edición de datos: sólo quien lo creó, mientras sea borrador o le hayan pedido información. */
export function canEditData(user: Pick<User, "id" | "role" | "active">, c: Pick<CaseRecord, "createdBy" | "status">, perms: RolePermissions): boolean {
  return can(user, "case.edit", perms) && c.createdBy === user.id && (c.status === "draft" || c.status === "info_requested");
}

/** Los borradores sólo los ve quien los crea. */
export function canView(user: Pick<User, "id" | "role" | "active">, c: Pick<CaseRecord, "createdBy" | "status">, perms: RolePermissions): boolean {
  if (!can(user, "case.read", perms)) return false;
  return c.status !== "draft" || c.createdBy === user.id;
}
