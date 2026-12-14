import { Injectable, computed, inject, signal } from '@angular/core';
import { Router, type CanActivateFn, type CanMatchFn } from '@angular/router';
import { EventLog } from '../../../shared/lab/event-log';

export const ROLES = ['guest', 'analyst', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export type Permission = 'reports:read' | 'admin:access';

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  guest: [],
  analyst: ['reports:read'],
  admin: ['reports:read', 'admin:access'],
};

/** Sesión SIMULADA: el rol se elige en la UI. En una app real vendría del token de identidad. */
@Injectable({ providedIn: 'root' })
export class SimulatedSession {
  readonly role = signal<Role>('guest');
  readonly permissions = computed(() => ROLE_PERMISSIONS[this.role()]);

  can(permission: Permission): boolean {
    return this.permissions().includes(permission);
  }
}

export type AuditKind = 'router' | 'guard' | 'resolver';

/** Registro común de eventos del router, decisiones de guards y resolvers. */
@Injectable({ providedIn: 'root' })
export class NavigationAudit {
  readonly log = new EventLog<AuditKind>(60);
}

/** canActivate funcional: deniega con un UrlTree hacia el inicio de la sección, indicando el permiso. */
export function requirePermission(permission: Permission): CanActivateFn {
  return () => {
    const session = inject(SimulatedSession);
    const allowed = session.can(permission);
    inject(NavigationAudit).log.push('guard', `canActivate(${permission}) con rol ${session.role()}: ${allowed ? 'permitido' : 'redirige'}`);
    return allowed || inject(Router).createUrlTree(['/routing'], { queryParams: { denied: permission } });
  };
}

/**
 * canMatch funcional: si no coincide, el router prueba la siguiente ruta con el mismo path
 * (aquí, una vista «sin acceso») y el chunk de administración no se descarga.
 */
export const adminMatch: CanMatchFn = () => {
  const session = inject(SimulatedSession);
  const matches = session.can('admin:access');
  inject(NavigationAudit).log.push('guard', `canMatch(admin) con rol ${session.role()}: ${matches ? 'coincide' : 'pasa a la siguiente ruta'}`);
  return matches;
};
