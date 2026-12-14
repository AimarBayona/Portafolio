import type { Routes } from '@angular/router';
import { adminMatch, requirePermission } from './data-access/access-policy';
import { projectResolver } from './data-access/project-directory';

/** Rutas hijas de /routing: cada vista es un chunk lazy con su propia política de acceso. */
export const ROUTING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./routing.page').then((m) => m.RoutingPage),
    title: 'Routing',
    children: [
      { path: '', loadComponent: () => import('./presentation/routing-home.view') },
      { path: 'reports', canActivate: [requirePermission('reports:read')], loadComponent: () => import('./presentation/reports.view') },
      { path: 'admin', canMatch: [adminMatch], loadComponent: () => import('./presentation/admin.view') },
      { path: 'admin', loadComponent: () => import('./presentation/restricted.view') },
      { path: 'projects/:id', resolve: { project: projectResolver }, loadComponent: () => import('./presentation/project-detail.view') },
    ],
  },
];
