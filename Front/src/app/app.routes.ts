import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

/**
 * Chaque page est chargée à la demande (lazy loading) : son code n'est téléchargé
 * que lorsque l'utilisateur ouvre l'adresse correspondante.
 */
export const routes: Routes = [
  // Page d'accueil : ouverte à tous ; la forêt et les chiffres s'affichent une fois connecté
  {
    path: '',
    pathMatch: 'full',
    title: 'Carnet de terrain',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  // Depuis l'exercice 06, l'API demande un jeton pour toutes les pollutions :
  // ces pages sont donc réservées aux utilisateurs connectés (authGuard sur le parent = sur toutes)
  {
    path: 'pollutions',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/pollutions/pollution.routes').then((m) => m.POLLUTION_ROUTES),
  },
  // Favoris de ce navigateur (store NGXS persistant) : la page relit les pollutions dans l'API,
  // elle demande donc aussi d'être connecté
  {
    path: 'favoris',
    title: 'Mes favoris',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/favorites/favorites.component').then((m) => m.FavoritesComponent),
  },
  // La forêt est maintenant sur l'accueil : l'ancienne adresse y mène
  { path: 'foret', redirectTo: '' },
  // Réservées aux visiteurs non connectés (voir core/guards/guest.guard.ts)
  {
    path: 'inscription',
    title: 'Créer un compte',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/sign-up/sign-up.component').then((m) => m.SignUpComponent),
  },
  {
    path: 'connexion',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'utilisateurs',
    title: 'Utilisateurs',
    canMatch: [adminGuard], // réservée aux admins : le code n'est même pas téléchargé sinon
    loadComponent: () =>
      import('./features/admin/user-list/user-list.component').then((m) => m.UserListComponent),
  },
  // Ancienne adresse du TP02
  { path: 'signalement', redirectTo: 'pollutions/nouvelle' },
  // Adresse inconnue : une vraie page 404 plutôt qu'une redirection silencieuse
  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
