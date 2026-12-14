import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Contenedor de presentación con proyección multi-slot. Cada slot tiene contenido
 * por defecto (fallback de <ng-content>) que se muestra si el consumidor no lo proyecta.
 */
@Component({
  selector: 'app-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card h-100">
      <div class="card-body d-grid gap-2">
        <header class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h3 class="h6 fw-semibold mb-0"><ng-content select="[panel-title]">Panel sin título</ng-content></h3>
          <ng-content select="[panel-badge]" />
        </header>
        <div class="small"><ng-content /></div>
        <footer class="d-flex flex-wrap gap-2">
          <ng-content select="[panel-actions]"><span class="small text-body-secondary">Sin acciones proyectadas</span></ng-content>
        </footer>
      </div>
    </article>
  `,
})
export class PanelComponent {}
