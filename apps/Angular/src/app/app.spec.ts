import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { FRAME_SECTIONS } from './core/host-bridge.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
  });

  it('crea el shell', () => {
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });

  it('las secciones cumplen el contrato del host (≤ 12, id y label válidos)', () => {
    expect(FRAME_SECTIONS.length).toBeLessThanOrEqual(12);
    for (const s of FRAME_SECTIONS) {
      expect(s.id).toMatch(/^[a-z0-9-]{1,40}$/);
      expect(s.label.length).toBeLessThanOrEqual(60);
    }
  });

  it('en modo standalone muestra su propia navegación de secciones', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(FRAME_SECTIONS.map((s) => s.label));
    expect(links).toHaveLength(10);
  });
});
