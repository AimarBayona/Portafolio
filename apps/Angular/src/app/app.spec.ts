import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
  });

  it('crea el shell', () => {
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });

  it('en modo standalone muestra su propia navegación de secciones', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Visión general', 'Casos técnicos', 'Arquitectura']);
  });
});
