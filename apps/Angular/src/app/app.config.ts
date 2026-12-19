import { ErrorHandler, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, type ApplicationConfig } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { FrameErrorHandler } from './core/frame-error-handler';
import { HostBridge } from './core/host-bridge.service';
import { LabGuideService } from './core/onboarding/lab-guide.service';
import { requestLogInterceptor } from './core/http/request-log.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([requestLogInterceptor])),
    provideClientHydration(withEventReplay()),
    { provide: ErrorHandler, useClass: FrameErrorHandler },
    // Conexión con el host al arrancar (no-op en SSR/prerender).
    provideAppInitializer(() => inject(HostBridge).connect()),
    // Recorridos guiados del laboratorio (kit compartido; sólo en el navegador).
    provideAppInitializer(() => inject(LabGuideService).start()),
  ],
};
