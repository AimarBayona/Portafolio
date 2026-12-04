import { Injectable, computed, signal } from '@angular/core';

export type RequestLogEntry = {
  id: number;
  method: string;
  url: string;
  status: number;
  durationMs: number;
};

/** Registro en memoria de las peticiones HTTP (alimentado por el interceptor). */
@Injectable({ providedIn: 'root' })
export class RequestLogStore {
  private seq = 0;
  private readonly entries = signal<RequestLogEntry[]>([]);

  readonly all = this.entries.asReadonly();
  readonly averageMs = computed(() => {
    const list = this.entries();
    return list.length ? Math.round(list.reduce((sum, e) => sum + e.durationMs, 0) / list.length) : 0;
  });

  add(entry: Omit<RequestLogEntry, 'id'>): void {
    this.entries.update((list) => [{ ...entry, id: ++this.seq }, ...list].slice(0, 20));
  }
}
