import { DestroyRef, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { HOST_DEV_ORIGIN, connectToHost, type HostConnection, type RecordState, type ThemeMode } from '@portfolio/contracts';

/** Inyectado en build mediante `define` (angular.json, o `scripts/build.mjs` desde PORTFOLIO_HOST_ORIGIN). Admite varios orígenes separados por comas. */
declare const PORTFOLIO_HOST_ORIGIN: string | undefined;

/** Secciones declaradas al host (máx. 12). Cada id es una ruta de primer nivel lazy. */
export const FRAME_SECTIONS = [
  { id: 'overview', label: 'Visión general' },
  { id: 'components', label: 'Componentes' },
  { id: 'signals', label: 'Signals' },
  { id: 'di', label: 'Inyección de dependencias' },
  { id: 'rxjs', label: 'RxJS' },
  { id: 'forms', label: 'Formularios' },
  { id: 'routing', label: 'Routing y guards' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'cases', label: 'Casos técnicos' },
  { id: 'architecture', label: 'Arquitectura' },
  { id: 'exchange', label: 'Intercambio con React' },
] as const;

export type FrameSectionId = (typeof FRAME_SECTIONS)[number]['id'];

const isSection = (value: string): value is FrameSectionId => FRAME_SECTIONS.some((s) => s.id === value);

/**
 * Puente con el host Next.js como servicio de DI. Encapsula @portfolio/contracts para que
 * ningún componente dependa del protocolo: los componentes sólo ven signals y métodos.
 * En SSR/prerender no hace nada (no existe `window`).
 */
@Injectable({ providedIn: 'root' })
export class HostBridge {
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private connection: HostConnection | null = null;

  readonly embedded = signal(false);
  readonly connected = signal(false);
  readonly theme = signal<ThemeMode>('light');
  /** Último estado del registro compartido difundido por el host (RECORD_STATE). */
  readonly record = signal<RecordState | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.connection?.disconnect());
  }

  connect(): void {
    if (!this.isBrowser || this.connection) return;
    const hostOrigin = typeof PORTFOLIO_HOST_ORIGIN === 'string' ? PORTFOLIO_HOST_ORIGIN : HOST_DEV_ORIGIN;

    this.connection = connectToHost({
      frameId: 'angular',
      sections: FRAME_SECTIONS.map((s) => ({ ...s })),
      hostOrigin,
      onNavigate: (section) => {
        if (isSection(section)) void this.router.navigate(['/', section]);
      },
      onTheme: (theme) => {
        this.theme.set(theme);
        // Activa también los ajustes de modo oscuro propios de Bootstrap (flechas, iconos…).
        document.documentElement.setAttribute('data-bs-theme', theme);
      },
      onConnectionChange: (value) => this.connected.set(value),
      onRecord: (state) => this.record.set(state),
    });
    this.embedded.set(this.connection.embedded);

    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const section = e.urlAfterRedirects.split(/[/?#]/).filter(Boolean)[0] ?? 'overview';
      if (isSection(section)) this.connection?.reportRoute(section);
    });
  }

  reportInteraction(action: string, detail?: string): void {
    this.connection?.reportInteraction(action, detail);
  }

  /** Propone un cambio del registro al host. alse si no hay conexión. */
  pushRecord(record: Record<string, unknown>, baseRevision: number): boolean {
    return this.connection?.pushRecord(record, baseRevision) ?? false;
  }

  reportError(error: unknown, fatal = false): void {
    this.connection?.reportError(error, fatal);
  }
}
