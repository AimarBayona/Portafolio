import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, type AbstractControl, type FormControl } from '@angular/forms';
import { filter, merge, scan, take } from 'rxjs';
import { HostBridge } from '../../core/host-bridge.service';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { COMPANY_SCHEMA, CONTACT_SCHEMA, CONTRACT_SCHEMA, applyDependencies, contactRow, createVendorForm } from './data-access/vendor-form.schema';
import { collectErrors, taxIdAvailableValidator } from './data-access/vendor.validators';
import { FORMS_EXCERPTS } from './forms.excerpts';
import { SchemaFieldComponent } from './presentation/schema-field.component';

const EXPLANATION: LabExplanation = {
  problem:
    'Formularios de alta con decenas de campos, filas repetibles y reglas que cruzan secciones: escritos a mano en la plantilla, cada cambio de requisitos toca HTML, validadores y tipos por separado.',
  decision:
    'Un esquema declarativo genera FormGroups tipados (el tipo de cada control se deriva del esquema), las reglas de grupo y de array son validadores puros y las dependencias entre campos se aplican en una única función.',
  advantages: [
    'getRawValue() conserva el tipo: añadir un campo al esquema actualiza el tipo del valor sin escribir interfaces.',
    'Los validadores son funciones puras con tests propios, independientes de la plantilla.',
    'Errores accesibles: aria-invalid, aria-describedby hacia el mensaje y foco en el primer campo inválido al enviar.',
  ],
  limitations: [
    'El esquema cubre los tipos de campo usados aquí; un motor genérico de formularios necesitaría layout, condiciones y traducciones declarativas.',
    'El estado de Reactive Forms no es un signal: se convierte con toSignal(form.events) para que las vistas OnPush se actualicen.',
  ],
  simulated: 'la comprobación del identificador fiscal es un validador asíncrono con timer de 600 ms; el envío no sale del navegador.',
};

type SubmitResult = { kind: 'pending' | 'invalid' | 'ok'; text: string };

@Component({
  selector: 'app-forms-page',
  imports: [LabSectionComponent, ReactiveFormsModule, SchemaFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Reactive Forms" heading="Formulario dinámico tipado"
      intro="Alta de proveedor (ficticio) generada desde un esquema: filas de contacto dinámicas, reglas entre campos, validación asíncrona y campos que se habilitan según otros."
      [explanation]="explanation" [excerpts]="excerpts">
      <form preview [formGroup]="form" (ngSubmit)="submit()" novalidate class="d-grid gap-4" aria-label="Alta de proveedor">
        <fieldset class="row g-3">
          <legend class="h6 fw-semibold">Empresa</legend>
          @for (f of companySchema; track f.key) {
            <div class="col-sm-6"><app-schema-field [field]="f" [control]="ctrl(form.controls.company, f.key)" idPrefix="vf-company" [revision]="revision()" /></div>
          }
        </fieldset>

        <fieldset class="d-grid gap-2" aria-describedby="vf-contacts-err">
          <legend class="h6 fw-semibold">Contactos ({{ form.controls.contacts.length }})</legend>
          @for (row of form.controls.contacts.controls; track row; let i = $index) {
            <div class="row g-2 align-items-end border-bottom pb-2" role="group" [attr.aria-label]="'Contacto ' + (i + 1)">
              @for (f of contactSchema; track f.key) {
                <div class="col-sm"><app-schema-field [field]="f" [control]="ctrl(row, f.key)" [idPrefix]="'vf-contact-' + i" [revision]="revision()" /></div>
              }
              <div class="col-sm-auto">
                <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="form.controls.contacts.length === 1"
                  [attr.aria-label]="'Eliminar contacto ' + (i + 1)" (click)="removeContact(i)">Eliminar</button>
              </div>
            </div>
          }
          <div id="vf-contacts-err" aria-live="polite">
            @if (form.controls.contacts.touched && form.controls.contacts.errors; as e) {
              <p class="small text-danger mb-0">
                @if (e['primaryContact']) { Debe haber exactamente un contacto principal (hay {{ e['primaryContact'].count }}). }
                @if (e['duplicateEmail']) { Email repetido: {{ e['duplicateEmail'].email }}. }
              </p>
            }
          </div>
          <div><button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" (click)="addContact()" [disabled]="form.controls.contacts.length >= 5">Añadir contacto</button></div>
        </fieldset>

        <fieldset class="row g-3" aria-describedby="vf-range-err">
          <legend class="h6 fw-semibold">Contrato y facturación</legend>
          @for (f of contractSchema; track f.key) {
            <div class="col-sm-6"><app-schema-field [field]="f" [control]="ctrl(form.controls.contract, f.key)" idPrefix="vf-contract" [revision]="revision()" /></div>
          }
          <div id="vf-range-err" class="col-12" aria-live="polite">
            @if (form.controls.contract.touched && form.controls.contract.hasError('dateRange')) {
              <p class="small text-danger mb-0">La fecha de inicio es posterior a la de fin.</p>
            }
          </div>
        </fieldset>

        <div class="d-grid gap-2">
          @if (result(); as r) {
            <p class="alert py-2 small mb-0" role="alert" [class.alert-danger]="r.kind === 'invalid'" [class.alert-success]="r.kind === 'ok'" [class.alert-info]="r.kind === 'pending'">{{ r.text }}</p>
          }
          <div class="d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-primary rounded-pill px-4">Validar y enviar</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="reset()">Restablecer</button>
          </div>
        </div>
      </form>

      <div inspector class="d-grid gap-3">
        <dl class="lab-kv">
          <dt>status</dt><dd>{{ snapshot().status }}</dd>
          <dt>dirty</dt><dd>{{ snapshot().dirty }}</dd>
          <dt>touched</dt><dd>{{ snapshot().touched }}</dd>
          <dt>pending</dt><dd>{{ snapshot().pending }}</dd>
          <dt>eventos</dt><dd>{{ revision() }}</dd>
        </dl>
        <div>
          <h3 class="h6 fw-semibold">Errores por ruta ({{ snapshot().errors.length }})</h3>
          <ul class="list-unstyled lab-log lab-scroll mb-0" style="max-height: 10rem">
            @for (e of snapshot().errors; track e.path) {
              <li class="py-1 border-bottom">{{ e.path }} → {{ e.keys.join(', ') }}</li>
            } @empty {
              <li class="text-body-secondary">Sin errores.</li>
            }
          </ul>
        </div>
        <div>
          <h3 class="h6 fw-semibold">getRawValue()</h3>
          <pre class="pf-code lab-scroll mb-0" tabindex="0" aria-label="Valor del formulario">{{ snapshot().value }}</pre>
        </div>
      </div>
    </app-lab-section>
  `,
})
export class FormsPage {
  private readonly host = inject(HostBridge);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = FORMS_EXCERPTS;
  protected readonly companySchema = COMPANY_SCHEMA;
  protected readonly contactSchema = CONTACT_SCHEMA;
  protected readonly contractSchema = CONTRACT_SCHEMA;

  protected readonly form = createVendorForm(taxIdAvailableValidator());
  /** Cada evento del árbol (valor, estado, touched, pristine, submit) incrementa la revisión. */
  protected readonly revision = toSignal(this.form.events.pipe(scan((n) => n + 1, 0)), { initialValue: 0 });
  protected readonly snapshot = computed(() => {
    this.revision();
    const f = this.form;
    return { status: f.status, dirty: f.dirty, touched: f.touched, pending: f.pending, errors: collectErrors(f), value: JSON.stringify(f.getRawValue(), null, 2) };
  });
  protected readonly result = signal<SubmitResult | null>(null);

  constructor() {
    const { company, contract } = this.form.controls;
    merge(company.controls.vatExempt.valueChanges, contract.controls.invoicing.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => applyDependencies(this.form));
  }

  protected ctrl(group: AbstractControl, key: string): FormControl<string> | FormControl<boolean> {
    return group.get(key) as FormControl<string> | FormControl<boolean>;
  }

  protected addContact(): void {
    this.form.controls.contacts.push(contactRow());
  }

  protected removeContact(index: number): void {
    if (this.form.controls.contacts.length > 1) this.form.controls.contacts.removeAt(index);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.pending) {
      this.result.set({ kind: 'pending', text: 'Esperando la validación asíncrona…' });
      this.form.statusChanges
        .pipe(filter((s) => s !== 'PENDING'), take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.finishSubmit());
      return;
    }
    this.finishSubmit();
  }

  protected reset(): void {
    this.form.reset();
    this.form.controls.contacts.clear();
    this.form.controls.contacts.push(contactRow('primary'));
    applyDependencies(this.form);
    this.result.set(null);
  }

  private finishSubmit(): void {
    if (this.form.invalid) {
      const count = collectErrors(this.form).length;
      this.result.set({ kind: 'invalid', text: `Hay ${count} errores. El foco se ha movido al primer campo inválido.` });
      this.focusFirstInvalid();
      this.host.reportInteraction('forms:submit', `inválido (${count} errores)`);
      return;
    }
    this.result.set({ kind: 'ok', text: 'Formulario válido. En esta demo el envío no sale del navegador.' });
    this.host.reportInteraction('forms:submit', 'válido');
  }

  /** Tras el render que pinta aria-invalid, enfoca el primer campo inválido en orden de documento. */
  private focusFirstInvalid(): void {
    afterNextRender(
      () => this.element.nativeElement.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus(),
      { injector: this.injector },
    );
  }
}
