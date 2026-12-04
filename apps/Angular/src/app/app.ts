import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FRAME_SECTIONS, HostBridge } from './core/host-bridge.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-lg py-4 py-sm-5 px-3 px-sm-4" style="max-width: 64rem">
      @if (!host.embedded()) {
        <nav aria-label="Secciones" class="mb-4 pb-3 border-bottom">
          <ul class="nav nav-pills gap-1 flex-nowrap overflow-auto">
            @for (s of sections; track s.id) {
              <li class="nav-item">
                <a class="nav-link rounded-pill text-nowrap" [routerLink]="'/' + s.id" routerLinkActive="active" ariaCurrentWhenActive="page">{{ s.label }}</a>
              </li>
            }
          </ul>
        </nav>
      }
      @if (navigating()) {
        <div class="route-progress" role="progressbar" aria-label="Cargando sección"></div>
      }
      <main class="pf-enter">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .route-progress { position: fixed; inset: 0 0 auto; height: 2px; background: var(--color-brand); animation: grow 0.8s var(--motion-ease-out) both; transform-origin: left; z-index: var(--z-toast); }
    @keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(0.85); } }
  `,
})
export class App {
  protected readonly host = inject(HostBridge);
  protected readonly sections = FRAME_SECTIONS;
  /** Indicador de carga de rutas lazy (chunks bajo demanda). */
  protected readonly navigating = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationStart) this.navigating.set(true);
        if (e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError) this.navigating.set(false);
      });
  }
}
