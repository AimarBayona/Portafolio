import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { LogEntry } from '../../../shared/lab/event-log';
import type { FlowStage } from '../data-access/catalog-search.flow';

const WINDOW_MS = 6000;
const TONE: Partial<Record<FlowStage, string>> = {
  request: 'lab-tone-active',
  success: 'lab-tone-ok',
  error: 'lab-tone-error',
  cancel: 'lab-tone-cancel',
  retry: 'lab-tone-cancel',
};

/** Diagrama tipo marble de las últimas emisiones reales: un carril por etapa, ventana de 6 s. */
@Component({
  selector: 'app-marble-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-1" aria-hidden="true">
      @for (lane of lanes(); track lane.stage) {
        <div class="d-flex align-items-center gap-2">
          <span class="font-monospace small text-body-secondary text-end flex-shrink-0" style="width: 4.5rem">{{ lane.stage }}</span>
          <div class="lab-track flex-grow-1">
            @for (d of lane.dots; track d.id) {
              <span class="lab-dot" [class]="d.tone" [style.left.%]="d.left" [title]="d.label"></span>
            }
          </div>
        </div>
      }
    </div>
    <p class="small text-body-secondary mt-2 mb-0">Ventana de {{ windowSeconds }} s hasta la última emisión. El detalle accesible está en la tabla.</p>
  `,
})
export class MarbleTimelineComponent {
  readonly entries = input.required<readonly LogEntry<FlowStage>[]>();
  readonly stages = input.required<readonly FlowStage[]>();
  protected readonly windowSeconds = WINDOW_MS / 1000;

  protected readonly lanes = computed(() => {
    const entries = this.entries();
    const end = entries.length ? Math.max(...entries.map((e) => e.at)) : 0;
    const start = end - WINDOW_MS;
    return this.stages().map((stage) => ({
      stage,
      dots: entries
        .filter((e) => e.kind === stage && e.at >= start)
        .map((e) => ({
          id: e.id,
          left: Math.min(98, Math.max(2, ((e.at - start) / WINDOW_MS) * 100)),
          tone: `lab-dot ${TONE[stage] ?? 'lab-tone-brand'}`,
          label: `${stage} ${e.detail} @${e.at} ms`,
        })),
    }));
  });
}
