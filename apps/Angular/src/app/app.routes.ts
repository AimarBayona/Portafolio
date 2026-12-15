import type { Routes } from '@angular/router';

/** Una ruta por sección declarada al host; cada feature se carga bajo demanda. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  { path: 'overview', loadComponent: () => import('./features/overview/overview.page').then((m) => m.OverviewPage), title: 'Índice de laboratorios' },
  {
    path: 'components',
    loadComponent: () => import('./features/components/components.page').then((m) => m.ComponentsPage),
    title: 'Componentes',
  },
  { path: 'signals', loadComponent: () => import('./features/signals/signals.page').then((m) => m.SignalsPage), title: 'Signals' },
  { path: 'di', loadChildren: () => import('./features/di/di.routes').then((m) => m.DI_ROUTES) },
  { path: 'rxjs', loadComponent: () => import('./features/rxjs/rxjs.page').then((m) => m.RxjsPage), title: 'RxJS' },
  { path: 'forms', loadComponent: () => import('./features/forms/forms.page').then((m) => m.FormsPage), title: 'Formularios' },
  { path: 'routing', loadChildren: () => import('./features/routing/routing.routes').then((m) => m.ROUTING_ROUTES) },
  { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage), title: 'Dashboard' },
  { path: 'cases', loadChildren: () => import('./features/releases/releases.routes').then((m) => m.RELEASES_ROUTES) },
  { path: 'architecture', loadComponent: () => import('./features/architecture/architecture.page').then((m) => m.ArchitecturePage), title: 'Arquitectura' },
  { path: 'exchange', loadComponent: () => import('./features/exchange/exchange.page').then((m) => m.ExchangePage), title: 'Intercambio con React' },
  { path: '**', redirectTo: 'overview' },
];
