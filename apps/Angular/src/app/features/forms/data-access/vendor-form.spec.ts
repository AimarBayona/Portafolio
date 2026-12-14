import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { firstValueFrom, isObservable, of, type Observable } from 'rxjs';
import { COMPANY_SCHEMA, applyDependencies, buildGroup, contactRow, createVendorForm } from './vendor-form.schema';
import {
  collectErrors,
  dateRangeValidator,
  describeErrors,
  exactlyOnePrimary,
  taxIdAvailableValidator,
  uniqueEmails,
} from './vendor.validators';

const noopAsync = () => of(null);

describe('buildGroup', () => {
  it('crea controles tipados con valores iniciales y validadores del esquema', () => {
    const group = buildGroup(COMPANY_SCHEMA);
    expect(group.controls.country.value).toBe('ES');
    expect(group.controls.vatExempt.value).toBe(false);
    group.controls.legalName.setValue('ab');
    expect(group.controls.legalName.errors).toEqual({ minlength: { requiredLength: 3, actualLength: 2 } });
    group.controls.taxId.setValue('es123');
    expect(group.controls.taxId.hasError('pattern')).toBe(true);
    group.controls.taxId.setValue('ES12345678');
    expect(group.controls.taxId.valid).toBe(true);
  });
});

describe('campos dependientes', () => {
  it('la exención y el canal de facturación habilitan sus campos', () => {
    const form = createVendorForm(noopAsync);
    const { company, contract } = form.controls;
    expect(company.controls.exemptionReason.disabled).toBe(true);
    expect(contract.controls.portalUrl.disabled).toBe(true);

    company.controls.vatExempt.setValue(true);
    contract.controls.invoicing.setValue('portal');
    applyDependencies(form);
    expect(company.controls.exemptionReason.enabled).toBe(true);
    expect(contract.controls.invoiceEmail.disabled).toBe(true);
    expect(contract.controls.portalUrl.enabled).toBe(true);
  });
});

describe('validadores', () => {
  it('dateRangeValidator rechaza inicio posterior al fin', () => {
    const group = (start: string, end: string) => new FormGroup({ s: new FormControl(start), e: new FormControl(end) });
    const v = dateRangeValidator('s', 'e');
    expect(v(group('2026-01-01', '2026-12-31'))).toBeNull();
    expect(v(group('2026-12-31', '2026-01-01'))).toEqual({ dateRange: { start: '2026-12-31', end: '2026-01-01' } });
    expect(v(group('', '2026-01-01'))).toBeNull();
  });

  it('exactlyOnePrimary y uniqueEmails validan el FormArray', () => {
    const rows = new FormArray([contactRow('primary'), contactRow('billing')]);
    rows.at(0).controls.email.setValue('a@x.dev');
    rows.at(1).controls.email.setValue('A@x.dev ');
    expect(exactlyOnePrimary(rows)).toBeNull();
    expect(uniqueEmails(rows)).toEqual({ duplicateEmail: { email: 'a@x.dev' } });
    rows.at(1).controls.role.setValue('primary');
    expect(exactlyOnePrimary(rows)).toEqual({ primaryContact: { count: 2 } });
  });

  it('taxIdAvailableValidator (simulado) marca los terminados en 000', async () => {
    const check = taxIdAvailableValidator(0);
    const run = (value: string) => {
      const result = check(new FormControl(value));
      return firstValueFrom(isObservable(result) ? result : (of(null) as Observable<null>));
    };
    await expect(run('ES12345000')).resolves.toEqual({ taxIdTaken: true });
    await expect(run('ES12345678')).resolves.toBeNull();
  });

  it('describeErrors prioriza required y usa el mensaje del patrón', () => {
    expect(describeErrors(null)).toBeNull();
    expect(describeErrors({ required: true, pattern: {} })).toBe('Campo obligatorio.');
    expect(describeErrors({ pattern: {} }, 'Usa https')).toBe('Usa https');
    expect(describeErrors({ minlength: { requiredLength: 3 } })).toBe('Mínimo 3 caracteres.');
  });

  it('collectErrors lista errores por ruta, incluidos grupo y array', () => {
    const form = createVendorForm(noopAsync);
    form.controls.contacts.push(contactRow('primary'));
    const paths = collectErrors(form).map((e) => e.path);
    expect(paths).toContain('form.company.legalName');
    expect(paths).toContain('form.contacts');
    expect(paths).toContain('form.contacts[1].email');
    expect(paths).not.toContain('form.company.exemptionReason');
  });
});
