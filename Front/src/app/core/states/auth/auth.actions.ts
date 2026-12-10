import { User } from '../../models/user.model';

/**
 * Actions de l'état d'authentification : elles décrivent ce qui arrive, sans rien exécuter.
 * Le « type » explicite ([Auth] …) identifie l'action dans le store.
 */

/**
 * L'utilisateur s'est connecté. Payload : l'utilisateur renvoyé par l'API (sans mot de passe)
 * et le jeton JWT lu dans l'en-tête Authorization de la réponse.
 */
export class Login {
  static readonly type = '[Auth] Login';
  constructor(
    public payload: User,
    public token: string,
  ) {}
}

/** L'utilisateur se déconnecte : la session est remise à zéro. */
export class Logout {
  static readonly type = '[Auth] Logout';
}
