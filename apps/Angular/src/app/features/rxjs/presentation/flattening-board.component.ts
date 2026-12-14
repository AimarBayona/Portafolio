import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Lane, LaneStatus } from '../data-access/flattening-lab';

const STATUS: Record<LaneStatus, { text: string; tone: string }> = {
  waiting: { text: 'en cola', tone: 'lab-tone-muted' },
  active: { text: 'en curso', tone: 'lab-tone-active' },
  done: { text: 'completada', tone: 'lab-tone-ok' },
  cancelled: { text: 'cancelada', tone: 'lab-tone-cancel' },
  ignored: { text: 'ignorada', tone: 'lab-tone-muted' },
};

/** Carriles de una estrategia: punto = emisión de la fuente, barra = vida de la petición interna. */
@Component({
  selector: 'app-flattening-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border rounded p-2 h-100">
      <p class="font-monospace small fw-semibold mb-2">{{ strategy() }}</p>
      <ol class="list-unstyled d-grid gap-1 mb-0">
        @for (l of lanes(); track l.id) {
          <li class="d-flex align-items-center gap-2 small">
            <span class="font-monospace flex-shrink-0" style="width: 1.75rem">#{{ l.id }}</span>
            <div class="lab-track flex-grow-1" aria-hidden="true">
              <span class="lab-dot lab-tone-brand" [style.left.%]="pct(l.emittedAt)"></span>
              @if (l.startedAt !== null) {
                <span class="lab-bar" [class]="'lab-bar ' + status[l.status].tone"
                  [style.left.%]="pct(l.startedAt)" [style.width.%]="pct((l.endedAt ?? l.startedAt + l.durationMs) - l.startedAt)"></span>
              }
            </div>
            <span class="text-body-secondary flex-shrink-0 text-end" style="width: 5.5rem">{{ status[l.status].text }}</span>
          </li>
        }
      </ol>
    </div>
  `,
})
export class FlatteningBoardComponent {
  readonly strategy = input.required<string>();
  readonly lanes = input.required<readonly Lane[]>();
  readonly scaleMs = input.required<number>();
  protected readonly status = STATUS;

  protected pct(ms: number): number {
    return Math.max(0, Math.min(100, (ms / this.scaleMs()) * 100));
  }
}
