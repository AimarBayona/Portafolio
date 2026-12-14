import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const FORMS_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'Tipos derivados del esquema',
    file: 'features/forms/data-access/vendor-form.schema.ts',
    code: `
type ValueOf<F extends FieldSchema> = F['type'] extends 'checkbox' ? boolean : string;
export type ControlsOf<S extends readonly FieldSchema[]> = { [K in S[number]['key']]: FormControl<ValueOf<Extract<S[number], { key: K }>>> };`,
  },
  {
    title: 'Construcción del formulario',
    file: 'features/forms/data-access/vendor-form.schema.ts',
    code: `
export function createVendorForm(taxIdCheck: AsyncValidatorFn) {
  const contract = buildGroup(CONTRACT_SCHEMA);
  contract.addValidators(dateRangeValidator('startDate', 'endDate'));
  const form = new FormGroup({
    company: buildGroup(COMPANY_SCHEMA, { taxId: taxIdCheck }),
    contacts: new FormArray([contactRow('primary')], { validators: [Validators.minLength(1), exactlyOnePrimary, uniqueEmails] }),
    contract,
  });
  applyDependencies(form);
  return form;
}`,
  },
  {
    title: 'Campos dependientes',
    file: 'features/forms/data-access/vendor-form.schema.ts',
    code: `
export function applyDependencies(form: VendorForm): void {
  const { company, contract } = form.controls;
  toggle(company.controls.exemptionReason, company.controls.vatExempt.value);
  const byEmail = contract.controls.invoicing.value === 'email';
  toggle(contract.controls.invoiceEmail, byEmail);
  toggle(contract.controls.portalUrl, !byEmail);
}`,
  },
  {
    title: 'Validador asíncrono (simulado)',
    file: 'features/forms/data-access/vendor.validators.ts',
    code: `
export function taxIdAvailableValidator(delayMs = 600): AsyncValidatorFn {
  return (control) =>
    timer(delayMs).pipe(map(() => (/000$/.test(String(control.value ?? '')) ? { taxIdTaken: true } : null)));
}`,
  },
  {
    title: 'Foco en el primer inválido',
    file: 'features/forms/forms.page.ts',
    code: `
  private focusFirstInvalid(): void {
    afterNextRender(
      () => this.element.nativeElement.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus(),
      { injector: this.injector },
    );
  }`,
  },
  {
    title: 'Errores accesibles',
    file: 'features/forms/presentation/schema-field.component.ts',
    code: `
        <input class="form-control form-control-sm" [type]="f.type" [id]="id()" [formControl]="c" autocomplete="off"
          [class.is-invalid]="s.showError" [attr.aria-invalid]="s.showError" [attr.aria-describedby]="s.describedBy" [attr.aria-required]="s.required" />`,
  },
];
