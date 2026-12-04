import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// La conexión con el host se inicia en provideAppInitializer (ver app.config.ts).
bootstrapApplication(App, appConfig).catch((err: unknown) => console.error(err));
