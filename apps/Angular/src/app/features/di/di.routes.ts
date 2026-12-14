import type { Routes } from '@angular/router';
import { provideBillingDomain } from './data-access/di-lab';

/** Rutas del feature DI. Los providers de la ruta crean un EnvironmentInjector propio del dominio. */
export const DI_ROUTES: Routes = [
  {
    path: '',
    providers: [provideBillingDomain('EU')],
    loadComponent: () => import('./di.page').then((m) => m.DiPage),
    title: 'Inyección de dependencias',
  },
];
