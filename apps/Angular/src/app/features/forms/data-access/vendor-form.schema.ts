import { FormArray, FormControl, FormGroup, Validators, type AsyncValidatorFn, type ValidatorFn } from '@angular/forms';
import { dateRangeValidator, exactlyOnePrimary, uniqueEmails } from './vendor.validators';

export type FieldType = 'text' | 'email' | 'date' | 'url' | 'select' | 'checkbox';
export type ValidatorSpec =
  | { kind: 'required' }
  | { kind: 'minLength'; value: number }
  | { kind: 'email' }
  | { kind: 'pattern'; value: RegExp; message: string };

export type FieldSchema = {
  key: string;
  label: string;
  type: FieldType;
  initial?: string | boolean;
  validators?: readonly ValidatorSpec[];
  options?: readonly { value: string; label: string }[];
  hint?: string;
};

/** Valor tipado de cada campo según su tipo declarado. */
type ValueOf<F extends FieldSchema> = F['type'] extends 'checkbox' ? boolean : string;
export type ControlsOf<S extends readonly FieldSchema[]> = { [K in S[number]['key']]: FormControl<ValueOf<Extract<S[number], { key: K }>>> };

export const COMPANY_SCHEMA = [
  { key: 'legalName', label: 'Razón social', type: 'text', validators: [{ kind: 'required' }, { kind: 'minLength', value: 3 }] },
  {
    key: 'taxId',
    label: 'Identificador fiscal',
    type: 'text',
    validators: [{ kind: 'required' }, { kind: 'pattern', value: /^[A-Z]{2}\d{8}$/, message: 'Dos letras mayúsculas y ocho dígitos, p. ej. ES12345678.' }],
    hint: 'Validación asíncrona simulada (600 ms): los que terminan en 000 figuran como registrados.',
  },
  {
    key: 'country',
    label: 'País',
    type: 'select',
    initial: 'ES',
    options: [
      { value: 'ES', label: 'España' },
      { value: 'MX', label: 'México' },
      { value: 'CO', label: 'Colombia' },
    ],
  },
  { key: 'vatExempt', label: 'Exento de impuestos', type: 'checkbox', initial: false },
  { key: 'exemptionReason', label: 'Motivo de la exención', type: 'text', validators: [{ kind: 'required' }], hint: 'Se habilita sólo si hay exención.' },
] as const satisfies readonly FieldSchema[];

export const CONTACT_SCHEMA = [
  { key: 'name', label: 'Nombre', type: 'text', validators: [{ kind: 'required' }] },
  { key: 'email', label: 'Email', type: 'email', validators: [{ kind: 'required' }, { kind: 'email' }] },
  {
    key: 'role',
    label: 'Rol',
    type: 'select',
    initial: 'billing',
    options: [
      { value: 'primary', label: 'Principal' },
      { value: 'billing', label: 'Facturación' },
      { value: 'technical', label: 'Técnico' },
    ],
  },
] as const satisfies readonly FieldSchema[];

export const CONTRACT_SCHEMA = [
  { key: 'startDate', label: 'Inicio', type: 'date', validators: [{ kind: 'required' }] },
  { key: 'endDate', label: 'Fin', type: 'date', validators: [{ kind: 'required' }] },
  {
    key: 'invoicing',
    label: 'Envío de facturas',
    type: 'select',
    initial: 'email',
    options: [
      { value: 'email', label: 'Por email' },
      { value: 'portal', label: 'Portal del proveedor' },
    ],
  },
  { key: 'invoiceEmail', label: 'Email de facturación', type: 'email', validators: [{ kind: 'required' }, { kind: 'email' }] },
  {
    key: 'portalUrl',
    label: 'URL del portal',
    type: 'url',
    validators: [{ kind: 'required' }, { kind: 'pattern', value: /^https:\/\/\S+$/, message: 'Debe empezar por https://' }],
  },
] as const satisfies readonly FieldSchema[];

function toValidators(specs: readonly ValidatorSpec[]): ValidatorFn[] {
  return specs.map((s) => {
    switch (s.kind) {
      case 'required':
        return Validators.required;
      case 'minLength':
        return Validators.minLength(s.value);
      case 'email':
        return Validators.email;
      case 'pattern':
        return Validators.pattern(s.value);
    }
  });
}

/** Construye un FormGroup tipado a partir del esquema: el tipo de cada control sale de `type`. */
export function buildGroup<const S extends readonly FieldSchema[]>(
  schema: S,
  asyncValidators: Readonly<Record<string, AsyncValidatorFn>> = {},
): FormGroup<ControlsOf<S>> {
  const controls: Record<string, FormControl<string | boolean>> = {};
  for (const field of schema) {
    const initial = field.initial ?? (field.type === 'checkbox' ? false : '');
    controls[field.key] = new FormControl<string | boolean>(initial, {
      nonNullable: true,
      validators: toValidators(field.validators ?? []),
      asyncValidators: asyncValidators[field.key] ?? null,
    });
  }
  return new FormGroup(controls) as unknown as FormGroup<ControlsOf<S>>;
}

export const contactRow = (role: 'primary' | 'billing' | 'technical' = 'billing') => {
  const row = buildGroup(CONTACT_SCHEMA);
  row.controls.role.setValue(role);
  return row;
};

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
}

export type VendorForm = ReturnType<typeof createVendorForm>;

/** Campos dependientes: habilita/deshabilita según otros valores (los deshabilitados no validan). */
export function applyDependencies(form: VendorForm): void {
  const { company, contract } = form.controls;
  toggle(company.controls.exemptionReason, company.controls.vatExempt.value);
  const byEmail = contract.controls.invoicing.value === 'email';
  toggle(contract.controls.invoiceEmail, byEmail);
  toggle(contract.controls.portalUrl, !byEmail);
}

function toggle(control: FormControl<string>, enabled: boolean): void {
  if (enabled && control.disabled) control.enable();
  if (!enabled && control.enabled) control.disable();
}
