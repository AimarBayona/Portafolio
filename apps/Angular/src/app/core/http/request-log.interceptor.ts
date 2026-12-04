import { HttpErrorResponse, HttpResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { RequestLogStore } from './request-log.store';

/**
 * Interceptor funcional: etiqueta cada petición con el frame de origen y mide su duración.
 * Punto único para cabeceras transversales, trazas y métricas (sin tocar los servicios).
 */
export const requestLogInterceptor: HttpInterceptorFn = (req, next) => {
  const log = inject(RequestLogStore);
  const started = performance.now();
  let status = 0;

  return next(req.clone({ setHeaders: { 'X-Portfolio-Frame': 'angular' } })).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) status = event.status;
      },
      error: (error: unknown) => {
        status = error instanceof HttpErrorResponse ? error.status : -1;
      },
    }),
    finalize(() =>
      log.add({ method: req.method, url: req.urlWithParams, status, durationMs: Math.round(performance.now() - started) }),
    ),
  );
};
