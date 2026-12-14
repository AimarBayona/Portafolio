import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ProjectResult } from '../data-access/project-directory';

/** Recibe el dato resuelto como input (withComponentInputBinding): sin ActivatedRoute en el componente. */
@Component({
  selector: 'app-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = project();
    @if (r.ok) {
      <dl class="lab-kv">
        <dt>id</dt><dd>{{ r.project.id }}</dd>
        <dt>nombre</dt><dd>{{ r.project.name }}</dd>
        <dt>responsable</dt><dd>{{ r.project.owner }}</dd>
        <dt>fase</dt><dd>{{ r.project.stage }}</dd>
      </dl>
    } @else {
      <p class="alert alert-danger small py-2 mb-0" role="alert">{{ r.message }} El resolver devolvió un error tipado; la navegación se completó.</p>
    }
  `,
})
export default class ProjectDetailView {
  readonly project = input.required<ProjectResult>();
}
