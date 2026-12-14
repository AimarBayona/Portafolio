import { RenderMode, type ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // La ruta protegida depende de una flag en cliente: no se prerenderiza.
  { path: 'cases/admin', renderMode: RenderMode.Client },
  // Las vistas hijas dependen del rol simulado (guards) y de parámetros: se renderizan en cliente.
  { path: 'routing/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
