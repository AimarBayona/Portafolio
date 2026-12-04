import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { delay, type Observable } from 'rxjs';
import type { Release } from './release.model';

/** Acceso a datos. Única pieza que conoce la URL; el resto del dominio depende de esta abstracción. */
@Injectable({ providedIn: 'root' })
export class ReleaseApi {
  private readonly http = inject(HttpClient);

  /** Latencia simulada de 400 ms (declarada en la UI) para hacer visible el estado de carga. */
  list(): Observable<Release[]> {
    return this.http.get<Release[]>('data/releases.json').pipe(delay(400));
  }
}
