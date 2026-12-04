import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type CaseInfo = {
  problem: string;
  context: string;
  constraints: string[];
  decision: string;
  advantages: string[];
  limitations: string[];
  alternatives: string[];
};

/**
 * Plantilla de caso técnico (misma estructura en los cuatro frameworks).
 * La demo se proyecta con <ng-content select="[demo]"> y el código con [code].
 */
@Component({
  selector: 'app-case-study',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="d-grid gap-4" [attr.aria-label]="heading()">
      <div class="row g-4">
        <dl class="col-lg-6 d-grid gap-3 mb-0">
          <div><dt class="pf-eyebrow">Problema</dt><dd class="mb-0 mt-1">{{ info().problem }}</dd></div>
          <div><dt class="pf-eyebrow">Contexto</dt><dd class="mb-0 mt-1">{{ info().context }}</dd></div>
          <div>
            <dt class="pf-eyebrow">Restricciones</dt>
            <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of info().constraints; track c) {<li>{{ c }}</li>}</ul></dd>
          </div>
          <div><dt class="pf-eyebrow">Decisión</dt><dd class="mb-0 mt-1">{{ info().decision }}</dd></div>
        </dl>
        <dl class="col-lg-6 d-grid gap-3 mb-0">
          <div>
            <dt class="pf-eyebrow">Ventajas</dt>
            <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of info().advantages; track c) {<li>+ {{ c }}</li>}</ul></dd>
          </div>
          <div>
            <dt class="pf-eyebrow">Limitaciones</dt>
            <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of info().limitations; track c) {<li>− {{ c }}</li>}</ul></dd>
          </div>
          <div>
            <dt class="pf-eyebrow">Alternativas consideradas</dt>
            <dd class="mb-0 mt-1"><ul class="list-unstyled mb-0">@for (c of info().alternatives; track c) {<li>{{ c }}</li>}</ul></dd>
          </div>
        </dl>
      </div>
      <div class="card demo">
        <div class="card-body p-3 p-sm-4">
          <p class="pf-eyebrow mb-3">Demostración ejecutable</p>
          <ng-content select="[demo]" />
        </div>
      </div>
      <details>
        <summary class="fw-medium">Implementación representativa</summary>
        <pre class="pf-code mt-3"><code>{{ code() }}</code></pre>
      </details>
    </section>
  `,
  styles: `
    .demo { border-top: 2px solid var(--color-brand); }
    summary { cursor: pointer; }
  `,
})
export class CaseStudyComponent {
  readonly heading = input.required<string>();
  readonly info = input.required<CaseInfo>();
  readonly code = input.required<string>();
}
