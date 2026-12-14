import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventType, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HostBridge } from '../../core/host-bridge.service';
import { formatOffset } from '../../shared/lab/event-log';
import { LabSectionComponent, type LabExplanation } from '../../shared/ui/lab-section.component';
import { NavigationAudit, ROLES, SimulatedSession, type Role } from './data-access/access-policy';
import { ROUTING_EXCERPTS } from './routing.excerpts';

const EXPLANATION: LabExplanation = {
  problem:
    'Las comprobaciones de acceso repartidas por los componentes dejan pasar rutas, descargan código que el usuario no puede usar y mezclan carga de datos con renderizado.',
  decision:
    'Guards y resolvers funcionales declarados en la configuración de rutas: canMatch para no resolver (ni descargar) la ruta, canActivate para redirigir con UrlTree y un resolver que entrega datos tipados al componente como input.',
  advantages: [
    'canMatch permite rutas alternativas con el mismo path: el usuario sin rol obtiene otra vista sin código de administración.',
    'El resolver convierte errores en un resultado tipado: la vista muestra el fallo y la navegación no queda a medias.',
    'Los guards son funciones con inject(): se prueban con runInInjectionContext sin TestBed de componentes.',
  ],
  limitations: [
    'Los guards de cliente son UX, no seguridad: la autorización real debe aplicarse en el backend.',
    'Un resolver bloquea la navegación hasta tener datos; para cargas largas suele ser mejor navegar y mostrar un estado de carga en la vista.',
  ],
  simulated: 'el rol es un selector local (no hay autenticación) y el directorio de proyectos responde con un timer de 500 ms; p-500 siempre falla.',
};

const ROLE_LABELS: Record<Role, string> = { guest: 'Invitado', analyst: 'Analista', admin: 'Administrador' };
const TRACKED: ReadonlySet<EventType> = new Set([
  EventType.NavigationStart,
  EventType.RouteConfigLoadStart,
  EventType.RouteConfigLoadEnd,
  EventType.GuardsCheckStart,
  EventType.GuardsCheckEnd,
  EventType.ResolveStart,
  EventType.ResolveEnd,
  EventType.NavigationEnd,
  EventType.NavigationCancel,
  EventType.NavigationError,
]);

@Component({
  selector: 'app-routing-page',
  imports: [LabSectionComponent, RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lab-section eyebrow="Routing" heading="Rutas lazy, guards y resolvers"
      intro="Cambia el rol simulado y navega: el registro muestra el orden real de eventos del router, la decisión de cada guard y la espera del resolver."
      [explanation]="explanation" [excerpts]="excerpts">
      <div preview class="d-grid gap-3">
        <fieldset>
          <legend class="form-label small mb-1">Sesión simulada: rol</legend>
          <div class="btn-group flex-wrap" role="group" aria-label="Rol simulado">
            @for (r of roles; track r) {
              <input type="radio" class="btn-check" name="rt-role" [id]="'rt-' + r" [checked]="r === session.role()" (change)="setRole(r)" />
              <label class="btn btn-sm btn-outline-secondary" [for]="'rt-' + r">{{ roleLabels[r] }}</label>
            }
          </div>
          <p class="form-text mb-0">Permisos: {{ session.permissions().join(', ') || 'ninguno' }}. Los guards se evalúan en la siguiente navegación.</p>
        </fieldset>
        <nav aria-label="Rutas de la demo">
          <ul class="nav nav-pills gap-1 flex-wrap small">
            @for (l of links; track l.path) {
              <li class="nav-item">
                <a class="nav-link py-1 px-2" [routerLink]="l.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">{{ l.label }}</a>
              </li>
            }
          </ul>
        </nav>
        <div class="border rounded p-3" aria-live="polite" [attr.aria-busy]="resolving()">
          @if (resolving()) {
            <p class="small text-body-secondary mb-2">Resolver en curso: la navegación espera a los datos…</p>
            <div class="pf-skeleton" style="height: 3rem"></div>
          }
          <div [hidden]="resolving()"><router-outlet /></div>
        </div>
      </div>

      <div inspector class="d-grid gap-2">
        <dl class="lab-kv">
          <dt>rol</dt><dd>{{ session.role() }}</dd>
          <dt>URL</dt><dd>{{ url() }}</dd>
        </dl>
        <div class="d-flex justify-content-between align-items-center">
          <h3 class="h6 fw-semibold mb-0">Router, guards y resolver</h3>
          <button type="button" class="btn btn-sm btn-link" (click)="audit.log.clear()">Vaciar</button>
        </div>
        <ol class="list-unstyled lab-log lab-scroll mb-0" aria-label="Registro de navegación, más reciente primero">
          @for (e of audit.log.entries(); track e.id) {
            <li class="py-1 border-bottom" [class.fw-semibold]="e.kind !== 'router'">
              <span class="text-body-secondary">{{ offset(e.at) }}</span> [{{ e.kind }}] {{ e.detail }}
            </li>
          } @empty {
            <li class="text-body-secondary">Navega para ver eventos.</li>
          }
        </ol>
      </div>
    </app-lab-section>
  `,
})
export class RoutingPage {
  private readonly router = inject(Router);
  private readonly host = inject(HostBridge);
  protected readonly session = inject(SimulatedSession);
  protected readonly audit = inject(NavigationAudit);
  protected readonly explanation = EXPLANATION;
  protected readonly excerpts = ROUTING_EXCERPTS;
  protected readonly roles = ROLES;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly offset = formatOffset;
  protected readonly links = [
    { path: '/routing', label: 'Inicio' },
    { path: '/routing/reports', label: 'Informes (canActivate)' },
    { path: '/routing/admin', label: 'Admin (canMatch)' },
    { path: '/routing/projects/p-101', label: 'p-101' },
    { path: '/routing/projects/p-404', label: 'p-404' },
    { path: '/routing/projects/p-500', label: 'p-500 (falla)' },
  ];

  protected readonly resolving = signal(false);
  protected readonly url = signal(this.router.url);

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e.type === EventType.ResolveStart) this.resolving.set(true);
      if (e.type === EventType.ResolveEnd || e.type === EventType.NavigationCancel || e.type === EventType.NavigationError) this.resolving.set(false);
      if (e.type === EventType.NavigationEnd) this.url.set(e.urlAfterRedirects);
      if (TRACKED.has(e.type)) this.audit.log.push('router', `${EventType[e.type]}${'url' in e ? ` ${e.url}` : ''}`);
    });
  }

  protected setRole(role: Role): void {
    this.session.role.set(role);
    this.host.reportInteraction('routing:role', role);
  }
}
