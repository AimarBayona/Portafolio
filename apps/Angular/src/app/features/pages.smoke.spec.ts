import { ErrorHandler, type Provider, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ComponentsPage } from './components/components.page';
import { DashboardPage } from './dashboard/dashboard.page';
import { provideBillingDomain } from './di/data-access/di-lab';
import { DiPage } from './di/di.page';
import { FormsPage } from './forms/forms.page';
import { RoutingPage } from './routing/routing.page';
import { RxjsPage } from './rxjs/rxjs.page';
import { SignalsPage } from './signals/signals.page';

/**
 * Renderiza cada página del laboratorio con detección de cambios real (modo desarrollo):
 * detecta errores de plantilla, NG0100 y escrituras de signals no permitidas.
 */
const PAGES: [string, Type<unknown>, Provider[]][] = [
  ['components', ComponentsPage, []],
  ['signals', SignalsPage, []],
  ['di', DiPage, provideBillingDomain('EU')],
  ['rxjs', RxjsPage, []],
  ['forms', FormsPage, []],
  ['routing', RoutingPage, []],
  ['dashboard', DashboardPage, []],
];

describe('páginas del laboratorio (smoke)', () => {
  for (const [name, page, providers] of PAGES) {
    it(`${name} renderiza Preview, Inspector, Explicación y Código sin errores`, async () => {
      const errors: unknown[] = [];
      TestBed.configureTestingModule({
        imports: [page],
        providers: [provideRouter([]), ...providers, { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } }],
      });
      const fixture = TestBed.createComponent(page);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const text = root.textContent ?? '';
      for (const label of ['Preview', 'Inspector', 'Explicación', 'Código']) expect(text).toContain(label);
      expect(root.querySelector('pre.lab-code')?.textContent?.length).toBeGreaterThan(0);
      expect(errors).toEqual([]);
      fixture.destroy();
    });
  }

  it('components registra los hooks de la sonda en orden', async () => {
    TestBed.configureTestingModule({ imports: [ComponentsPage], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ComponentsPage);
    await fixture.whenStable();
    const hooks = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('ol.lab-log strong')).map((e) => e.textContent);
    expect(hooks.reverse().slice(0, 5)).toEqual(['constructor', 'ngOnChanges', 'ngOnInit', 'ngAfterContentInit', 'ngAfterViewInit']);
  });

  it('forms enfoca el primer campo inválido al enviar vacío', async () => {
    TestBed.configureTestingModule({ imports: [FormsPage], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(FormsPage);
    document.body.appendChild(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('vf-company-legalName');
    expect(document.activeElement?.getAttribute('aria-describedby')).toContain('vf-company-legalName-err');
    fixture.destroy();
  });
});
