import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReactiveFormsModule, type FormControl } from '@angular/forms';
import type { FieldSchema } from '../data-access/vendor-form.schema';
import { describeErrors } from '../data-access/vendor.validators';

/**
 * Renderiza un campo a partir de su esquema. El estado de un FormControl no es un signal:
 * `revision` (contador de eventos del formulario) indica a este componente OnPush cuándo releerlo.
 */
@Component({
  selector: 'app-schema-field',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let c = control();
    @let f = field();
    @let s = view();
    @if (f.type === 'checkbox') {
      <div class="form-check mt-md-4">
        <input class="form-check-input" type="checkbox" [id]="id()" [formControl]="c" />
        <label class="form-check-label" [for]="id()">{{ f.label }}</label>
      </div>
    } @else {
      <label class="form-label small mb-1" [for]="id()">{{ f.label }}@if (s.required) {<span aria-hidden="true"> *</span>}</label>
      @if (f.type === 'select') {
        <select class="form-select form-select-sm" [id]="id()" [formControl]="c" [class.is-invalid]="s.showError"
          [attr.aria-invalid]="s.showError" [attr.aria-describedby]="s.describedBy">
          @for (o of f.options ?? []; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
        </select>
      } @else {
        <input class="form-control form-control-sm" [type]="f.type" [id]="id()" [formControl]="c" autocomplete="off"
          [class.is-invalid]="s.showError" [attr.aria-invalid]="s.showError" [attr.aria-describedby]="s.describedBy" [attr.aria-required]="s.required" />
      }
      @if (s.pending) { <p class="form-text mb-0" [id]="id() + '-pending'" aria-live="polite">Comprobando (simulado)…</p> }
      @if (f.hint) { <p class="form-text mb-0" [id]="id() + '-hint'">{{ f.hint }}</p> }
      @if (s.showError) { <p class="invalid-feedback d-block mb-0" [id]="id() + '-err'">{{ s.message }}</p> }
    }
  `,
})
export class SchemaFieldComponent {
  readonly field = input.required<FieldSchema>();
  readonly control = input.required<FormControl<string> | FormControl<boolean>>();
  readonly idPrefix = input.required<string>();
  readonly revision = input.required<number>();

  protected readonly id = computed(() => `${this.idPrefix()}-${this.field().key}`);

  protected readonly view = computed(() => {
    this.revision();
    const c = this.control();
    const f = this.field();
    const showError = c.invalid && (c.touched || c.dirty);
    const pattern = f.validators?.find((v) => v.kind === 'pattern');
    const ids = [f.hint ? `${this.id()}-hint` : '', showError ? `${this.id()}-err` : '', c.pending ? `${this.id()}-pending` : ''].filter(Boolean);
    return {
      showError,
      pending: c.pending,
      required: (f.validators ?? []).some((v) => v.kind === 'required'),
      describedBy: ids.length ? ids.join(' ') : null,
      message: describeErrors(c.errors, pattern?.kind === 'pattern' ? pattern.message : undefined),
    };
  });
}
