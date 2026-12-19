import { tourErrors } from '@portfolio/onboarding';
import { FRAME_SECTIONS } from '../host-bridge.service';
import { ANGULAR_INTRO_TOUR, ANGULAR_TOURS, angularTourFor } from './tours';

describe('recorridos del laboratorio Angular', () => {
  const sections: string[] = FRAME_SECTIONS.map((s) => s.id);

  it('cumplen el esquema compartido', () => {
    for (const t of ANGULAR_TOURS) expect(tourErrors(t, { route: /^[a-z-]+$/ })).toEqual([]);
  });

  it('cada paso vive en una sección real del laboratorio', () => {
    for (const t of ANGULAR_TOURS) for (const s of t.steps) expect(sections).toContain(s.route);
  });

  it('el recorrido inicial existe y los contextuales apuntan a recorridos existentes', () => {
    const ids = ANGULAR_TOURS.map((t) => t.id);
    expect(ids).toContain(ANGULAR_INTRO_TOUR);
    for (const s of sections) {
      const ctx = angularTourFor(s);
      if (ctx) expect(ids).toContain(ctx);
    }
  });
});
