import { Injectable, computed, inject, signal } from '@angular/core';
import { ReleaseApi } from './release.api';
import { ENVIRONMENTS, STATUSES, type Environment, type Release, type ReleaseStatus } from './release.model';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Estado del dominio con signals: fuente de verdad única, derivaciones con `computed`
 * y mutaciones inmutables expuestas como métodos (sin setters públicos).
 */
@Injectable({ providedIn: 'root' })
export class ReleaseStore {
  private readonly api = inject(ReleaseApi);

  private readonly releases = signal<Release[]>([]);
  private readonly loadState = signal<LoadState>('idle');
  readonly query = signal('');
  readonly environment = signal<Environment | 'all'>('all');

  readonly state = this.loadState.asReadonly();
  readonly all = this.releases.asReadonly();

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const env = this.environment();
    return this.releases().filter(
      (r) => (env === 'all' || r.environment === env) && (!q || r.service.includes(q) || r.version.includes(q)),
    );
  });

  readonly byStatus = computed(() => {
    const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<ReleaseStatus, number>;
    for (const r of this.filtered()) counts[r.status]++;
    return counts;
  });

  readonly environments = ENVIRONMENTS;

  load(): void {
    if (this.loadState() === 'loading') return;
    this.loadState.set('loading');
    this.api.list().subscribe({
      next: (list) => {
        this.releases.set(list);
        this.loadState.set('ready');
      },
      error: () => this.loadState.set('error'),
    });
  }

  add(release: Omit<Release, 'id'>): Release {
    const created: Release = { ...release, id: `r-${Date.now().toString(36)}` };
    this.releases.update((list) => [created, ...list]);
    return created;
  }

  isDuplicate(service: string, version: string): boolean {
    return this.releases().some((r) => r.service === service && r.version === version);
  }
}
