import { Routes } from '@angular/router';

import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { pollutionAuthorGuard } from './guards/pollution-author.guard';

/**
 * Routes de la fonctionnalité « pollutions », chargées à la demande (loadChildren dans
 * app.routes.ts) : leur code n'est téléchargé qu'à la première visite d'une adresse /pollutions/…
 * Toutes demandent d'être connecté : authGuard est placé sur la route parente, dans app.routes.ts.
 */
export const POLLUTION_ROUTES: Routes = [
  {
    path: '',
    title: 'Pollutions signalées',
    loadComponent: () =>
      import('./pollution-list/pollution-list.component').then((m) => m.PollutionListComponent),
  },
  // « nouvelle » doit être déclarée avant « :id », sinon elle serait lue comme un identifiant
  {
    path: 'nouvelle',
    title: 'Signaler une pollution',
    canDeactivate: [unsavedChangesGuard], // « quitter sans enregistrer ? »
    loadComponent: () =>
      import('./pollution-declaration/pollution-declaration.component').then(
        (m) => m.PollutionDeclarationComponent,
      ),
  },
  {
    path: ':id',
    title: 'Fiche pollution',
    loadComponent: () =>
      import('./pollution-detail/pollution-detail.component').then((m) => m.PollutionDetailComponent),
  },
  {
    path: ':id/modifier',
    title: 'Modifier une pollution',
    // Seulement l'auteur ou un admin (la connexion est déjà vérifiée par la route parente)
    canActivate: [pollutionAuthorGuard],
    canDeactivate: [unsavedChangesGuard], // « quitter sans enregistrer ? »
    loadComponent: () =>
      import('./pollution-edit/pollution-edit.component').then((m) => m.PollutionEditComponent),
  },
];
