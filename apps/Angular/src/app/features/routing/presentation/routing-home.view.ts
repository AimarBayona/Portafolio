import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Vista por defecto de /routing. `denied` llega del query param por withComponentInputBinding. */
@Component({
  selector: 'app-routing-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (denied()) {
      <p class="alert alert-warning small py-2 mb-2" role="alert">
        El guard <code>canActivate</code> redirigió aquí: falta el permiso <code>{{ denied() }}</code>.
      </p>
    }
    <p class="small mb-0">Vista pública de la sección. Elige un rol y navega a las rutas protegidas o a un proyecto con resolver.</p>
  `,
})
export default class RoutingHomeView {
  readonly denied = input<string>();
}
