import { Injectable, inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import { catchError, map, of, tap, timer, type Observable } from 'rxjs';
import { NavigationAudit } from './access-policy';

export type Project = { id: string; name: string; owner: string; stage: 'discovery' | 'build' | 'operate' };
export type ProjectResult = { ok: true; project: Project } | { ok: false; id: string; message: string };

/** Proyectos ficticios para la demo. */
export const PROJECTS: readonly Project[] = [
  { id: 'p-101', name: 'Portal de proveedores', owner: 'Equipo Plataforma', stage: 'build' },
  { id: 'p-102', name: 'Motor de conciliación', owner: 'Equipo Finanzas', stage: 'operate' },
];

/** Directorio SIMULADO: latencia fija y un id que siempre falla (p-500) para mostrar el estado de error. */
@Injectable({ providedIn: 'root' })
export class ProjectDirectory {
  latencyMs = 500;

  fetch(id: string): Observable<Project> {
    return timer(this.latencyMs).pipe(
      map(() => {
        if (id === 'p-500') throw new Error('Fallo simulado del servicio de proyectos (500).');
        const project = PROJECTS.find((p) => p.id === id);
        if (!project) throw new Error(`El proyecto ${id} no existe (404).`);
        return project;
      }),
    );
  }
}

/**
 * Resolver funcional: la navegación espera a los datos. Los errores se convierten en un
 * resultado tipado para que la vista muestre el fallo en lugar de cancelar la navegación.
 */
export const projectResolver: ResolveFn<ProjectResult> = (route) => {
  const id = route.paramMap.get('id') ?? '';
  const audit = inject(NavigationAudit).log;
  audit.push('resolver', `project(${id}) → solicitando`);
  return inject(ProjectDirectory)
    .fetch(id)
    .pipe(
      map((project): ProjectResult => ({ ok: true, project })),
      catchError((error: unknown) => of<ProjectResult>({ ok: false, id, message: error instanceof Error ? error.message : 'Error desconocido' })),
      tap((result) => audit.push('resolver', `project(${id}) → ${result.ok ? 'datos' : 'error controlado'}`)),
    );
};
