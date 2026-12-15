import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RECORD_PRIORITIES, RECORD_STATUSES, explainRecord, type RecordState, type SharedRecord } from '@portfolio/contracts';
import { HostBridge } from '../../core/host-bridge.service';

/** Sin respuesta del host en este plazo, el cambio queda pendiente (enlace cortado o host caído). */
const ACK_TIMEOUT_MS = 3000;

type Feedback = { tone: 'success' | 'warning' | 'danger'; title: string; lines: readonly string[] };

/**
 * Editor Angular del registro compartido (Reactive Forms tipado + signals).
 * Angular no conoce a React: envía RECORD_PUSH al host con la revisión sobre la que editó y
 * aplica el RECORD_STATE que el host difunde. Si llega una revisión ajena con el formulario
 * modificado, no se pisa el borrador: se avisa y el host resolverá el conflicto al enviar.
 */
@Component({
  selector: 'app-exchange-page',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-grid gap-4">
      <header>
        <p class="pf-eyebrow mb-2">Intercambio · Angular</p>
        <h1 class="h3 fw-semibold">Edita y envía a React</h1>
        <p class="text-body-secondary mb-0">
          Formulario reactivo tipado. Angular propone el cambio al host; el host lo valida con el contrato compartido, controla la revisión y lo reenvía a React.
        </p>
      </header>

      @if (!host.embedded()) {
        <div class="alert alert-secondary mb-0">Esta sección necesita al host: ábrela desde la página «Angular ↔ React» del portafolio.</div>
      } @else if (!state()) {
        <p class="text-body-secondary mb-0" role="status">{{ host.connected() ? 'Esperando el registro del host…' : 'Conectando con el host…' }}</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card"><div class="card-body d-grid gap-3">
          <p class="small font-monospace text-body-secondary mb-0 d-flex flex-wrap column-gap-3">
            <span>{{ recordId() }}</span>
            <span>base: revisión {{ base() }}</span>
            <span>último editor: {{ state()?.record?.updatedBy }}</span>
            @if (form.dirty) { <span class="text-warning-emphasis">borrador sin enviar</span> }
          </p>
          <div>
            <label class="form-label fw-medium" for="ex-title">Título</label>
            <input id="ex-title" class="form-control" formControlName="title" [class.is-invalid]="form.controls.title.invalid && form.controls.title.touched" aria-describedby="ex-title-err" />
            <div id="ex-title-err" class="invalid-feedback">Entre 5 y 90 caracteres.</div>
          </div>
          <div class="row g-3">
            <div class="col-sm-4">
              <label class="form-label fw-medium" for="ex-priority">Prioridad</label>
              <select id="ex-priority" class="form-select" formControlName="priority">
                @for (p of priorities; track p) { <option [value]="p">{{ p }}</option> }
              </select>
            </div>
            <div class="col-sm-4">
              <label class="form-label fw-medium" for="ex-status">Estado</label>
              <select id="ex-status" class="form-select" formControlName="status">
                @for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }
              </select>
            </div>
            <div class="col-sm-4">
              <label class="form-label fw-medium" for="ex-estimate">Estimación (h)</label>
              <input id="ex-estimate" type="number" inputmode="numeric" class="form-control" formControlName="estimate" [class.is-invalid]="form.controls.estimate.invalid && form.controls.estimate.touched" aria-describedby="ex-estimate-err" />
              <div id="ex-estimate-err" class="invalid-feedback">Entero entre 1 y 400.</div>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-primary rounded-pill" [disabled]="pending() || !host.connected()">{{ pending() ? 'Esperando al host…' : 'Enviar a React' }}</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill" [disabled]="pending() || !host.connected()" (click)="sendInvalid()">Enviar con error</button>
            @if (state()?.status === 'conflict' || form.dirty) {
              <button type="button" class="btn btn-outline-secondary rounded-pill" (click)="loadCurrent()">Cargar la revisión vigente ({{ state()?.revision }})</button>
            }
          </div>
        </div></form>
      }

      <div role="status" aria-live="polite">
        @if (feedback(); as f) {
          <div [class]="'alert mb-0 alert-' + f.tone">
            <p class="fw-semibold mb-1">{{ f.title }}</p>
            @if (f.lines.length) {
              <ul class="mb-0 ps-3">@for (l of f.lines; track l) { <li>{{ l }}</li> }</ul>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class ExchangePage {
  protected readonly host = inject(HostBridge);
  protected readonly priorities = RECORD_PRIORITIES;
  protected readonly statuses = RECORD_STATUSES;

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(90)]],
    priority: ['media' as SharedRecord['priority']],
    status: ['borrador' as SharedRecord['status']],
    estimate: [1, [Validators.required, Validators.min(1), Validators.max(400)]],
  });

  protected readonly state = signal<RecordState | null>(null);
  protected readonly base = signal(0);
  protected readonly recordId = signal('');
  protected readonly pending = signal(false);
  protected readonly feedback = signal<Feedback | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    // Cada RECORD_STATE del host: confirma, rechaza, informa de conflicto o trae un cambio de React.
    effect(() => {
      const incoming = this.host.record();
      if (incoming) untracked(() => this.apply(incoming));
    });
  }

  private apply(incoming: RecordState): void {
    const mine = this.pending();
    this.state.set(incoming);
    this.pending.set(false);
    clearTimeout(this.timer);
    if (incoming.status !== 'synced') {
      this.feedback.set({
        tone: 'danger',
        title: incoming.status === 'conflict' ? 'Conflicto: otra aplicación cambió el registro' : 'El host rechazó el cambio',
        lines: incoming.reasons,
      });
      return;
    }
    if (mine || !this.form.dirty) this.load(incoming);
    if (mine) this.feedback.set({ tone: 'success', title: `Confirmado: revisión ${incoming.revision}`, lines: ['El host aceptó el cambio y lo reenvió a React.'] });
    else if (incoming.record.updatedBy === 'react')
      this.feedback.set(
        this.form.dirty
          ? { tone: 'warning', title: `React publicó la revisión ${incoming.revision}`, lines: [`Tu borrador sigue sobre la revisión ${this.base()}: al enviarlo, el host lo tratará como conflicto.`] }
          : { tone: 'success', title: `Recibido de React: revisión ${incoming.revision}`, lines: [] },
      );
  }

  private load(state: RecordState): void {
    const { title, priority, status, estimate, id } = state.record;
    this.form.reset({ title, priority, status, estimate });
    this.base.set(state.revision);
    this.recordId.set(id);
  }

  protected loadCurrent(): void {
    const current = this.state();
    if (current) this.load(current);
    this.feedback.set(null);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    const current = this.state();
    if (!current) return;
    const candidate = { ...current.record, ...this.form.getRawValue() };
    const errors = this.form.invalid ? ['Revisa los campos marcados.'] : explainRecord(candidate);
    if (errors.length) {
      this.feedback.set({ tone: 'danger', title: 'Revisa el formulario', lines: errors });
      return;
    }
    this.send(candidate, `revisión ${this.base()}`);
  }

  /** Salta la validación local a propósito: demuestra que la autoridad es el host. */
  protected sendInvalid(): void {
    const current = this.state();
    if (current) this.send({ ...current.record, ...this.form.getRawValue(), title: 'x', priority: 'urgente' }, 'payload inválido');
  }

  private send(record: Record<string, unknown>, label: string): void {
    if (!this.host.pushRecord(record, this.base())) {
      this.feedback.set({ tone: 'warning', title: 'Sin conexión con el host', lines: ['El cambio no se envió; el borrador se conserva.'] });
      return;
    }
    this.pending.set(true);
    this.feedback.set(null);
    this.host.reportInteraction('exchange:push', label);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.pending.set(false);
      this.feedback.set({ tone: 'warning', title: 'Sin respuesta del host', lines: ['El enlace parece cortado. El borrador se conserva: reenvíalo cuando vuelva la conexión.'] });
    }, ACK_TIMEOUT_MS);
  }
}
