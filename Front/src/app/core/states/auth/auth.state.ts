import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';

import { User } from '../../models/user.model';
import { Login, Logout } from './auth.actions';

/** Forme de l'état d'authentification dans le store. */
export interface AuthStateModel {
  user: User | null;
  /** Jeton d'accès JWT, envoyé à l'API à chaque requête par l'intercepteur (auth.interceptor.ts). */
  token: string | null;
  isAuthenticated: boolean;
}

/** État au démarrage, et après une déconnexion. */
const DEFAULTS: AuthStateModel = { user: null, token: null, isAuthenticated: false };

/**
 * L'utilisateur connecté, seulement s'il a un jeton. Une session enregistrée avant l'exercice 06
 * (sans jeton) ne compte donc plus : l'API la refuserait, il faut se reconnecter.
 */
function currentUser(state: AuthStateModel): User | null {
  return state.isAuthenticated && state.token ? state.user : null;
}

/**
 * État d'authentification (NGXS) : la source unique qui dit qui est connecté.
 * - name 'auth' : sa clé dans le store, et dans le localStorage (StoragePlugin, voir app.config.ts) ;
 * - les méthodes @Action produisent un NOUVEL état (jamais de modification sur place) ;
 * - les @Selector lisent l'état pour l'interface ; ils sont mémorisés.
 * Depuis l'exercice 06, l'API délivre un jeton JWT à la connexion : il est gardé ici, avec
 * l'utilisateur, et le StoragePlugin le recopie dans le localStorage (la session survit à un F5).
 */
@State<AuthStateModel>({ name: 'auth', defaults: DEFAULTS })
@Injectable()
export class AuthState {
  // ----- Sélecteurs (lecture seule, sans effet) -----

  @Selector()
  static user(state: AuthStateModel): User | null {
    return currentUser(state);
  }

  /** Le jeton à envoyer à l'API (null si personne n'est connecté). */
  @Selector()
  static token(state: AuthStateModel): string | null {
    return currentUser(state) ? state.token : null;
  }

  @Selector()
  static isAuthenticated(state: AuthStateModel): boolean {
    return currentUser(state) !== null;
  }

  /** Nom affiché dans le menu : « Romain Ziegler ». */
  @Selector()
  static username(state: AuthStateModel): string {
    const user = currentUser(state);
    return user ? `${user.prenom} ${user.nom}` : '';
  }

  @Selector()
  static isAdmin(state: AuthStateModel): boolean {
    return currentUser(state)?.role === 'admin';
  }

  /**
   * Qui peut modifier ou supprimer un signalement : son auteur, ou un admin.
   * Le sélecteur renvoie une fonction, appelée avec l'auteur de la pollution.
   */
  @Selector()
  static canManage(state: AuthStateModel): (auteurId: number | null | undefined) => boolean {
    return (auteurId) => {
      const user = currentUser(state);
      if (!user) return false;
      return user.role === 'admin' || (auteurId != null && auteurId === user.id);
    };
  }

  // ----- Actions (écriture) -----

  @Action(Login)
  login(ctx: StateContext<AuthStateModel>, action: Login): void {
    ctx.patchState({ user: action.payload, token: action.token, isAuthenticated: true });
  }

  @Action(Logout)
  logout(ctx: StateContext<AuthStateModel>): void {
    ctx.setState(DEFAULTS);
  }
}
