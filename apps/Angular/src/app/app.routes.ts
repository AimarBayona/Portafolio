import type { Routes } from '@angular/router';

/** Una ruta por sección declarada al host; cada feature se carga bajo demanda. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  { path: 'overview', loadComponent: () => import('./features/overview/overview.page').then((m) => m.OverviewPage), title: 'Visión general' },
  { path: 'cases', loadChildren: () => import('./features/releases/releases.routes').then((m) => m.RELEASES_ROUTES) },
  { path: 'architecture', loadComponent: () => import('./features/architecture/architecture.page').then((m) => m.ArchitecturePage), title: 'Arquitectura' },
  { path: '**', redirectTo: 'overview' },
];
