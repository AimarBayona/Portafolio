import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Route } from '@angular/router';
import { routes } from './app.routes';
import { FRAME_SECTIONS } from './core/host-bridge.service';
import { COMPONENTS_EXCERPTS } from './features/components/components.excerpts';
import { DASHBOARD_EXCERPTS } from './features/dashboard/dashboard.excerpts';
import { DI_EXCERPTS } from './features/di/di.excerpts';
import { FORMS_EXCERPTS } from './features/forms/forms.excerpts';
import { ROUTING_EXCERPTS } from './features/routing/routing.excerpts';
import { RXJS_EXCERPTS } from './features/rxjs/rxjs.excerpts';
import { SIGNALS_EXCERPTS } from './features/signals/signals.excerpts';
import { dedent } from './shared/lab/code-excerpt';

/**
 * Los extractos de la pestaña «Código» son copias literales. Este spec lee cada archivo real
 * del disco y falla si un extracto ya no está contenido en él (así no pueden quedar obsoletos).
 * `ng test` se ejecuta con el directorio de la app como cwd.
 */
const APP_DIR = resolve(process.cwd(), 'src/app');
const normalize = (text: string) => text.replace(/\r\n/g, '\n');

const ALL = {
  components: COMPONENTS_EXCERPTS,
  signals: SIGNALS_EXCERPTS,
  di: DI_EXCERPTS,
  rxjs: RXJS_EXCERPTS,
  forms: FORMS_EXCERPTS,
  routing: ROUTING_EXCERPTS,
  dashboard: DASHBOARD_EXCERPTS,
};

describe('extractos de código', () => {
  it('se ejecuta desde la raíz de la app', () => {
    expect(existsSync(resolve(APP_DIR, 'app.routes.ts'))).toBe(true);
  });

  for (const [feature, excerpts] of Object.entries(ALL)) {
    describe(feature, () => {
      it('tiene al menos dos extractos con títulos únicos', () => {
        expect(excerpts.length).toBeGreaterThanOrEqual(2);
        expect(new Set(excerpts.map((e) => e.title)).size).toBe(excerpts.length);
      });

      for (const excerpt of excerpts) {
        it(`«${excerpt.title}» existe literalmente en ${excerpt.file}`, () => {
          const path = resolve(APP_DIR, excerpt.file);
          expect(existsSync(path)).toBe(true);
          const source = normalize(readFileSync(path, 'utf8'));
          const code = normalize(excerpt.code).replace(/^\n/, '');
          expect(dedent(code).length).toBeGreaterThan(0);
          expect(source).toContain(code);
        });
      }
    });
  }
});

describe('secciones y rutas', () => {
  it('cada sección declarada al host tiene una ruta lazy de primer nivel', () => {
    const lazy = new Set(routes.filter((r: Route) => r.loadComponent || r.loadChildren).map((r) => r.path));
    for (const section of FRAME_SECTIONS) expect(lazy.has(section.id)).toBe(true);
  });
});
