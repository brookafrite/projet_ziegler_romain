import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ToastService } from '../services/toast.service';
import { Logout } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';

/**
 * Intercepteur HTTP (HttpInterceptorFn) : il voit passer TOUTES les requêtes de HttpClient.
 * Il évite d'ajouter le jeton à la main dans chaque service. Pour les requêtes vers NOTRE API :
 * 1. il ajoute l'en-tête « Authorization: Bearer <jeton> », lu dans le store NGXS ;
 * 2. si l'API répond 401 (jeton absent, invalide ou expiré), il déconnecte l'utilisateur et
 *    l'envoie vers la connexion, avec ?retour=… pour revenir à la même page ensuite.
 * Les autres adresses (recherche d'adresse de la Géoplateforme…) ne reçoivent jamais le jeton.
 * La connexion elle-même est laissée telle quelle : un 401 y veut dire « mauvais mot de passe ».
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isOurApi = req.url.startsWith(environment.apiUrl);
  const isLogin = isOurApi && req.url.endsWith('/login');
  if (!isOurApi || isLogin) return next(req);

  const store = inject(Store);
  const router = inject(Router);
  const toastService = inject(ToastService);

  const token = store.selectSnapshot(AuthState.token);
  // Une requête est non modifiable : clone() en crée une copie avec l'en-tête en plus
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        if (store.selectSnapshot(AuthState.isAuthenticated)) {
          store.dispatch(new Logout());
          toastService.error('Votre session a expiré : reconnectez-vous.');
        }
        const retour = router.url.startsWith('/connexion') ? undefined : router.url;
        router.navigate(['/connexion'], { queryParams: { retour } });
      }
      return throwError(() => err); // le composant reçoit quand même l'erreur
    }),
  );
};
