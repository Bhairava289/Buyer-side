import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

// NOTE: if your CLI generated extra provider lines (provideBrowserGlobalErrorListeners(),
// provideZoneChangeDetection(...) or provideZonelessChangeDetection()), keep them in this array.
export const appConfig: ApplicationConfig = {
  providers: [
    // withComponentInputBinding: route params and query params arrive as component input()s
    provideRouter(routes, withComponentInputBinding()),
    // withInterceptors: the token is attached to every request in ONE place
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
