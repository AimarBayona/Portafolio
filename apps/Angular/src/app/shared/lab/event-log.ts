import { signal } from '@angular/core';

export type LogEntry<K extends string = string> = { id: number; at: number; kind: K; detail: string };
export type Clock = () => number;

const monotonicClock: Clock = () => (typeof performance === 'undefined' ? Date.now() : performance.now());

/**
 * Registro acotado con marca de tiempo relativa (ms desde su creación o último `clear`).
 * Las entradas más recientes van primero; el estado es un signal de sólo lectura.
 */
export class EventLog<K extends string = string> {
  private seq = 0;
  private origin: number;
  private readonly list = signal<LogEntry<K>[]>([]);
  readonly entries = this.list.asReadonly();

  constructor(
    private readonly capacity = 50,
    private readonly clock: Clock = monotonicClock,
  ) {
    this.origin = clock();
  }

  /** Milisegundos transcurridos desde el origen del registro. */
  now(): number {
    return Math.round(this.clock() - this.origin);
  }

  push(kind: K, detail = ''): LogEntry<K> {
    const entry: LogEntry<K> = { id: ++this.seq, at: this.now(), kind, detail };
    this.list.update((list) => [entry, ...list].slice(0, this.capacity));
    return entry;
  }

  clear(): void {
    this.list.set([]);
    this.origin = this.clock();
  }
}

/** `+1234 ms` con ancho fijo para alinear columnas en monoespaciada. */
export const formatOffset = (ms: number): string => `+${String(Math.max(0, Math.round(ms))).padStart(5, ' ')} ms`;
