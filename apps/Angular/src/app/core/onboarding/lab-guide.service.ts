import { DestroyRef, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter, take } from 'rxjs';
import type { LabGuide } from '@portfolio/onboarding/kit';
import { HostBridge } from '../host-bridge.service';
import { ANGULAR_INTRO_TOUR, ANGULAR_TOURS, angularTourFor } from './tours';

/**
 * Onboarding contextual del laboratorio. Monta el kit compartido de @portfolio/onboarding
 * (motor, renderizador y editor en Shadow DOM) sólo en el navegador y tras la primera
 * navegación; en SSR/prerender no hace nada.
 */
@Injectable({ providedIn: 'root' })
export class LabGuideService {
  private readonly router = inject(Router);
  private readonly host = inject(HostBridge);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private guide: LabGuide | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.guide?.destroy());
  }

  private route(): string {
    return this.router.url.split(/[/?#]/).filter(Boolean)[0] ?? 'overview';
  }

  start(): void {
    if (!this.isBrowser || this.guide) return;
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), take(1))
      .subscribe(async () => {
        const { mountLabGuide } = await import('@portfolio/onboarding/kit');
        this.guide = mountLabGuide({
          lab: 'angular',
          labName: 'Angular Enterprise Architecture Lab',
          tours: ANGULAR_TOURS,
          introTour: ANGULAR_INTRO_TOUR,
          getRoute: () => this.route(),
          navigate: (r) => void this.router.navigate(['/', r]),
          onRouteChange: (listener) => {
            const sub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(listener);
            return () => sub.unsubscribe();
          },
          embedded: this.host.embedded(),
          contextOf: angularTourFor,
          defaultTemplate: 'minimal',
        });
      });
  }
}
