import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  inject,
  input,
  type AfterContentInit,
  type AfterViewInit,
  type OnChanges,
  type OnDestroy,
  type OnInit,
  type SimpleChanges,
} from '@angular/core';
import { LifecycleLog } from '../data-access/lifecycle-log';

/** Sonda que registra cada hook en LifecycleLog (inyectado desde la página). */
@Component({
  selector: 'app-lifecycle-probe',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border rounded p-3 small">
      <p class="mb-1">Sonda <strong class="font-monospace">{{ label() }}</strong></p>
      <ng-content />
    </div>
  `,
})
export class LifecycleProbeComponent implements OnChanges, OnInit, AfterContentInit, AfterViewInit, OnDestroy {
  readonly label = input.required<string>();
  private readonly log = inject(LifecycleLog);

  constructor() {
    this.log.record('constructor', 'inputs aún sin valor');
    afterNextRender(() => this.log.record('afterNextRender', 'DOM disponible (sólo navegador)'));
  }

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['label'];
    if (change) this.log.record('ngOnChanges', `label: ${JSON.stringify(change.previousValue ?? null)} → ${JSON.stringify(change.currentValue)}`);
  }

  ngOnInit(): void {
    this.log.record('ngOnInit', `label inicial = ${this.label()}`);
  }

  ngAfterContentInit(): void {
    this.log.record('ngAfterContentInit', 'contenido proyectado resuelto');
  }

  ngAfterViewInit(): void {
    this.log.record('ngAfterViewInit', 'vista propia creada');
  }

  ngOnDestroy(): void {
    this.log.record('ngOnDestroy', `sonda ${this.label()} desmontada`);
  }
}
