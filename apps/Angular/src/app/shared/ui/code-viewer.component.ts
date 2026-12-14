import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { dedent, type CodeExcerpt } from '../lab/code-excerpt';

/** Visor de extractos reales. La selección se reinicia (linkedSignal) si cambia la lista. */
@Component({
  selector: 'app-code-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Extractos de código">
      @for (e of excerpts(); track e.file + e.title; let i = $index) {
        <button type="button" class="btn btn-sm rounded-pill" [class.btn-secondary]="i === active()"
          [class.btn-outline-secondary]="i !== active()" [attr.aria-pressed]="i === active()" (click)="active.set(i)">{{ e.title }}</button>
      }
    </div>
    @if (current(); as c) {
      <p class="small text-body-secondary font-monospace text-break mb-2">src/app/{{ c.file }}</p>
      <pre class="pf-code lab-code" tabindex="0" [attr.aria-label]="'Extracto de ' + c.file"><code>{{ code() }}</code></pre>
    }
  `,
})
export class CodeViewerComponent {
  readonly excerpts = input.required<readonly CodeExcerpt[]>();
  protected readonly active = linkedSignal({ source: this.excerpts, computation: () => 0 });
  protected readonly current = computed(() => this.excerpts()[this.active()] ?? null);
  protected readonly code = computed(() => dedent(this.current()?.code ?? ''));
}
