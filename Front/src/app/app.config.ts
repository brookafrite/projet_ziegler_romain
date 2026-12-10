import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideStore } from '@ngxs/store';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { AuthState } from './core/states/auth/auth.state';
import { FavoritesState } from './core/states/favorites/favorites.state';

// Dates en français pour le pipe date (ex. « 9 octobre 2026 »)
registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding : le paramètre :id de l'URL arrive dans un @Input() id
    // withInMemoryScrolling 'top' : chaque nouvelle page s'ouvre en haut
    // (le retour à la liste retrouve sa position grâce à ListReturnService)
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // authInterceptor : ajoute le jeton à chaque appel de notre API, et gère le 401 (session expirée)
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    // Store NGXS : deux états, « qui est connecté » (AuthState) et les favoris (FavoritesState).
    // Le StoragePlugin recopie ces deux clés dans le localStorage à chaque changement, et les
    // relit au démarrage : la session et les favoris survivent à un rafraîchissement (F5).
    provideStore([AuthState, FavoritesState], withNgxsStoragePlugin({ keys: ['auth', 'favorites'] })),
  ]
};
