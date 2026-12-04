import { Injectable, inject, signal } from '@angular/core';
import { Router, type CanMatchFn } from '@angular/router';

/** Flags de funcionalidad en memoria (en producción vendrían de configuración remota). */
@Injectable({ providedIn: 'root' })
export class FeatureFlags {
  readonly releaseAdmin = signal(false);

  toggleReleaseAdmin(): void {
    this.releaseAdmin.update((v) => !v);
  }
}

/**
 * Guard funcional `canMatch`: si la flag está apagada la ruta ni siquiera se resuelve
 * (su chunk lazy no se descarga) y se redirige a la vista bloqueada.
 */
export const releaseAdminGuard: CanMatchFn = () => {
  const flags = inject(FeatureFlags);
  return flags.releaseAdmin() || inject(Router).createUrlTree(['/cases'], { queryParams: { locked: 'admin' } });
};
