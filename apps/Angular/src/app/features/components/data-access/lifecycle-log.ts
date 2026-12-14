import { Injectable, computed } from '@angular/core';
import { EventLog } from '../../../shared/lab/event-log';

export const LIFECYCLE_HOOKS = [
  'constructor',
  'ngOnChanges',
  'ngOnInit',
  'ngAfterContentInit',
  'ngAfterViewInit',
  'afterNextRender',
  'ngOnDestroy',
] as const;
export type LifecycleHook = (typeof LIFECYCLE_HOOKS)[number];

/**
 * Registro de hooks de ciclo de vida. Sin `providedIn`: se provee en la página,
 * así cada visita empieza con un registro vacío y se destruye con ella.
 */
@Injectable()
export class LifecycleLog {
  private readonly log = new EventLog<LifecycleHook>(40);
  readonly entries = this.log.entries;

  readonly counts = computed(() => {
    const counts = Object.fromEntries(LIFECYCLE_HOOKS.map((h) => [h, 0])) as Record<LifecycleHook, number>;
    for (const e of this.entries()) counts[e.kind]++;
    return counts;
  });

  record(hook: LifecycleHook, detail = ''): void {
    this.log.push(hook, detail);
  }

  clear(): void {
    this.log.clear();
  }
}
