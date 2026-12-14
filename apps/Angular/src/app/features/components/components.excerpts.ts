import type { CodeExcerpt } from '../../shared/lab/code-excerpt';

/** Copias literales; `code-excerpts.spec.ts` comprueba que siguen presentes en cada archivo. */
export const COMPONENTS_EXCERPTS: readonly CodeExcerpt[] = [
  {
    title: 'Contrato con signals',
    file: 'features/components/presentation/quantity-stepper.component.ts',
    code: `
export class QuantityStepperComponent {
  readonly label = input.required<string>();
  readonly min = input(0);
  readonly max = input(10);
  readonly value = model(0);
  readonly limitReached = output<'min' | 'max'>();

  protected readonly id = \`qs-\${++nextId}\`;

  step(delta: number): void {
    const result = applyStep(this.value(), delta, this.min(), this.max());
    if (result.limit) this.limitReached.emit(result.limit);
    else this.value.set(result.value);
  }
}`,
  },
  {
    title: 'Slots con fallback',
    file: 'features/components/presentation/panel.component.ts',
    code: `
        <header class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h3 class="h6 fw-semibold mb-0"><ng-content select="[panel-title]">Panel sin título</ng-content></h3>
          <ng-content select="[panel-badge]" />
        </header>
        <div class="small"><ng-content /></div>
        <footer class="d-flex flex-wrap gap-2">
          <ng-content select="[panel-actions]"><span class="small text-body-secondary">Sin acciones proyectadas</span></ng-content>
        </footer>`,
  },
  {
    title: 'Uso: two-way binding',
    file: 'features/components/components.page.ts',
    code: `
          <app-quantity-stepper label="Puestos" [max]="maxSeats()" [(value)]="seats" (limitReached)="onLimit('Puestos', $event)" />
          <app-quantity-stepper label="Licencias" [min]="1" [max]="seats()" [(value)]="licenses" (limitReached)="onLimit('Licencias', $event)" />`,
  },
  {
    title: 'Sonda de ciclo de vida',
    file: 'features/components/presentation/lifecycle-probe.component.ts',
    code: `
  constructor() {
    this.log.record('constructor', 'inputs aún sin valor');
    afterNextRender(() => this.log.record('afterNextRender', 'DOM disponible (sólo navegador)'));
  }

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['label'];
    if (change) this.log.record('ngOnChanges', \`label: \${JSON.stringify(change.previousValue ?? null)} → \${JSON.stringify(change.currentValue)}\`);
  }`,
  },
];
