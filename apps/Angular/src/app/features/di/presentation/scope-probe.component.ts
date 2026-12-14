import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AuditTrail, ScopedCounter } from '../data-access/di-lab';

/** Cada instancia de este componente declara su propio ScopedCounter; AuditTrail viene de root. */
@Component({
  selector: 'app-scope-probe',
  providers: [ScopedCounter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border rounded p-3 h-100 d-grid gap-2">
      <p class="fw-semibold small mb-0">{{ name() }}</p>
      <dl class="lab-kv">
        <dt>ScopedCounter</dt><dd>{{ counter.id }}</dd>
        <dt>valor</dt><dd>{{ counter.value() }}</dd>
        <dt>AuditTrail</dt><dd>{{ audit.id }}</dd>
      </dl>
      <div><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" (click)="bump()">Incrementar {{ name() }}</button></div>
    </div>
  `,
})
export class ScopeProbeComponent {
  readonly name = input.required<string>();
  protected readonly counter = inject(ScopedCounter);
  protected readonly audit = inject(AuditTrail);

  protected bump(): void {
    this.counter.increment();
    this.audit.record(`${this.name()} → ${this.counter.id} = ${this.counter.value()}`);
  }
}
