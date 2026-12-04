import type { Routes } from '@angular/router';
import { releaseAdminGuard } from './feature-flags';

/** Rutas del feature «releases». Se cargan en bloque bajo /cases (loadChildren). */
export const RELEASES_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./release-board.page').then((m) => m.ReleaseBoardPage), title: 'Casos técnicos' },
  { path: 'admin', canMatch: [releaseAdminGuard], loadComponent: () => import('./release-admin.page'), title: 'Administración' },
];
