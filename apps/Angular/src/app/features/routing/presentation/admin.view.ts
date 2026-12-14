import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Chunk lazy que sólo se descarga si canMatch(admin) coincide. */
@Component({
  selector: 'app-admin-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="small mb-0"><strong>Administración.</strong> <code>canMatch</code> coincidió: este chunk se ha descargado ahora.</p>`,
})
export default class AdminView {}
