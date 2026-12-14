import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { CodeExcerpt } from '../lab/code-excerpt';
import { CodeViewerComponent } from './code-viewer.component';

export type LabExplanation = {
  problem: string;
  decision: string;
  advantages: string[];
  limitations: string[];
  /** Qué parte de la demo es simulada (se declara siempre en la UI). */
  simulated?: string;
};

/**
 * Estructura común de cada experiencia: Preview · Inspector · Explicación · Código.
 * Proyección multi-slot: [preview] e [inspector]; el resto llega por inputs.
 */
@Component({
  selector: 'app-lab-section',
  imports: [CodeViewerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-4">
      <header>
        <p class="pf-eyebrow mb-2">{{ eyebrow() }}</p>
        <h1 class="h2 fw-semibold">{{ heading() }}</h1>
        <p class="text-body-secondary mb-0">{{ intro() }}</p>
      </header>
      @if (explanation().simulated; as sim) {
        <p class="alert alert-info small py-2 mb-0"><strong>Simulación:</strong> {{ sim }}</p>
      }
      <div class="row g-3">
        <section [class]="stacked() ? 'col-12' : 'col-lg-7'" aria-labelledby="lab-preview">
          <div class="card h-100 lab-accent"><div class="card-body p-3 p-sm-4">
            <h2 id="lab-preview" class="pf-eyebrow mb-3">Preview</h2>
            <ng-content select="[preview]" />
          </div></div>
        </section>
        <section [class]="stacked() ? 'col-12' : 'col-lg-5'" aria-labelledby="lab-inspector">
          <div class="card h-100"><div class="card-body p-3 p-sm-4">
            <h2 id="lab-inspector" class="pf-eyebrow mb-3">Inspector</h2>
            <ng-content select="[inspector]" />
          </div></div>
        </section>
      </div>
      <section aria-labelledby="lab-explain">
        <h2 id="lab-explain" class="pf-eyebrow mb-3">Explicación</h2>
        <div class="row g-4">
          <dl class="col-lg-6 d-grid gap-3 mb-0">
            <div><dt class="fw-semibold small">Problema</dt><dd class="mb-0 mt-1">{{ explanation().problem }}</dd></div>
            <div><dt class="fw-semibold small">Decisión</dt><dd class="mb-0 mt-1">{{ explanation().decision }}</dd></div>
          </dl>
          <dl class="col-lg-6 d-grid gap-3 mb-0">
            <div>
              <dt class="fw-semibold small">Ventajas</dt>
              <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of explanation().advantages; track c) {<li>+ {{ c }}</li>}</ul></dd>
            </div>
            <div>
              <dt class="fw-semibold small">Costes y límites</dt>
              <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of explanation().limitations; track c) {<li>− {{ c }}</li>}</ul></dd>
            </div>
          </dl>
        </div>
      </section>
      <section aria-labelledby="lab-code">
        <h2 id="lab-code" class="pf-eyebrow mb-3">Código</h2>
        <app-code-viewer [excerpts]="excerpts()" />
      </section>
    </div>
  `,
})
export class LabSectionComponent {
  readonly eyebrow = input.required<string>();
  readonly heading = input.required<string>();
  readonly intro = input.required<string>();
  readonly explanation = input.required<LabExplanation>();
  readonly excerpts = input.required<readonly CodeExcerpt[]>();
  /** Preview e Inspector a ancho completo (timelines, tablas). */
  readonly stacked = input(false);
}
