import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Ruta alternativa con el mismo path «admin»: el router llega aquí cuando canMatch no coincide. */
@Component({
  selector: 'app-restricted-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="alert alert-secondary small py-2 mb-0" role="status">
      Sin acceso a administración. <code>canMatch</code> devolvió false y el router resolvió la siguiente ruta con el mismo path;
      el chunk de administración no se ha descargado.
    </p>
  `,
})
export default class RestrictedView {}
