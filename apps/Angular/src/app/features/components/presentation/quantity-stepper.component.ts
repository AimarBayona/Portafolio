import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { applyStep } from '../data-access/stepper-logic';

let nextId = 0;

/** Control de presentación: estado bidireccional con `model()`, configuración con `input()`, eventos con `output()`. */
@Component({
  selector: 'app-quantity-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" [attr.aria-labelledby]="id + '-label'" class="d-flex flex-wrap align-items-center gap-2">
      <span [id]="id + '-label'" class="small fw-medium me-auto">{{ label() }}</span>
      <button type="button" class="btn btn-sm btn-outline-secondary" [attr.aria-label]="'Restar ' + label()" (click)="step(-1)">−</button>
      <output class="font-monospace text-center" style="min-width: 2.5rem" aria-live="polite">{{ value() }}</output>
      <button type="button" class="btn btn-sm btn-outline-secondary" [attr.aria-label]="'Sumar ' + label()" (click)="step(1)">+</button>
    </div>
  `,
})
export class QuantityStepperComponent {
  readonly label = input.required<string>();
  readonly min = input(0);
  readonly max = input(10);
  readonly value = model(0);
  readonly limitReached = output<'min' | 'max'>();

  protected readonly id = `qs-${++nextId}`;

  step(delta: number): void {
    const result = applyStep(this.value(), delta, this.min(), this.max());
    if (result.limit) this.limitReached.emit(result.limit);
    else this.value.set(result.value);
  }
}
