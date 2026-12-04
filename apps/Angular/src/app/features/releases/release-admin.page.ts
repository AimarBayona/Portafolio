import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RequestLogStore } from '../../core/http/request-log.store';
import { ReleaseStore } from './data/release.store';
import { FeatureFlags } from './feature-flags';

/** Ruta lazy protegida por `releaseAdminGuard`. Su chunk sólo se descarga si la flag está activa. */
@Component({
  selector: 'app-release-admin',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-4">
      <header>
        <p class="pf-eyebrow mb-2">Ruta protegida · /cases/admin</p>
        <h1 class="h2 fw-semibold">Administración de releases</h1>
        <p class="text-body-secondary mb-0">Has llegado aquí porque el guard <code>canMatch</code> permitió la ruta. Este componente se cargó en un chunk independiente.</p>
      </header>
      <div class="row g-3">
        <div class="col-sm-4"><div class="card h-100"><div class="card-body"><p class="small text-body-secondary mb-1">Releases en memoria</p><p class="h3 mb-0">{{ store.all().length }}</p></div></div></div>
        <div class="col-sm-4"><div class="card h-100"><div class="card-body"><p class="small text-body-secondary mb-1">Peticiones HTTP</p><p class="h3 mb-0">{{ requests.all().length }}</p></div></div></div>
        <div class="col-sm-4"><div class="card h-100"><div class="card-body"><p class="small text-body-secondary mb-1">Latencia media</p><p class="h3 mb-0">{{ requests.averageMs() }} ms</p></div></div></div>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/cases" class="btn btn-primary rounded-pill px-4">Volver a los casos</a>
        <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="flags.toggleReleaseAdmin()" routerLink="/cases">Desactivar flag y salir</button>
      </div>
    </div>
  `,
})
export default class ReleaseAdminPage {
  protected readonly store = inject(ReleaseStore);
  protected readonly requests = inject(RequestLogStore);
  protected readonly flags = inject(FeatureFlags);
}
