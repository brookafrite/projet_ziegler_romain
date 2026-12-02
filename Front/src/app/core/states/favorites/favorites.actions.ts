import { Pollution } from '../../../features/pollutions/models/pollution.model';

/**
 * Actions de l'état des favoris : elles décrivent ce qui arrive, sans rien exécuter.
 * C'est FavoritesState (favorites.state.ts) qui fabrique le nouvel état.
 */

/** Ajoute une pollution aux favoris (sans effet si elle y est déjà). */
export class AddFavorite {
  static readonly type = '[Favorites] Add';
  constructor(public pollution: Pollution) {}
}

/** Retire une pollution des favoris, par son identifiant. */
export class RemoveFavorite {
  static readonly type = '[Favorites] Remove';
  constructor(public pollutionId: number | string) {}
}

/** Ajoute la pollution si elle n'est pas en favori, la retire sinon (bouton étoile). */
export class ToggleFavorite {
  static readonly type = '[Favorites] Toggle';
  constructor(public pollution: Pollution) {}
}

/** Vide toute la liste des favoris. */
export class ClearFavorites {
  static readonly type = '[Favorites] Clear';
}

/**
 * Remet les favoris à jour avec la liste reçue de l'API : statut, titre… changés depuis l'ajout,
 * et favoris dont le signalement a été supprimé. (Ajout au sujet : « suivre leur évolution ».)
 */
export class SyncFavorites {
  static readonly type = '[Favorites] Sync';
  constructor(public pollutions: readonly Pollution[]) {}
}
