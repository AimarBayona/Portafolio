import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Chunk lazy protegido por canActivate(reports:read): se descarga, pero sólo se activa con permiso. */
@Component({
  selector: 'app-reports-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="small mb-0"><strong>Informes.</strong> Activada por <code>canActivate</code> con el permiso <code>reports:read</code>.</p>`,
})
export default class ReportsView {}
