import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';

import { Pollution } from '../../../features/pollutions/models/pollution.model';
import { isUploadedPhoto } from '../../../shared/utils/image';
import { AddFavorite, ClearFavorites, RemoveFavorite, SyncFavorites, ToggleFavorite } from './favorites.actions';

/** Forme de l'état des favoris dans le store. */
export interface FavoritesStateModel {
  items: Pollution[];
}

/** Compare deux identifiants, reçus en nombre (API) ou en texte (adresse de la page). */
function sameId(a: number | string | undefined, b: number | string | undefined): boolean {
  return a != null && b != null && String(a) === String(b);
}

/**
 * Copie de la pollution à garder en favori. Une photo envoyée depuis l'appareil (base64, environ
 * 200 Ko) n'est pas recopiée : le localStorage est limité à environ 5 Mo, quelques dizaines de
 * favoris le rempliraient et plus rien ne serait enregistré. La page Favoris la relit dans l'API.
 */
function toFavorite(pollution: Pollution): Pollution {
  return isUploadedPhoto(pollution.photoUrl) ? { ...pollution, photoUrl: null } : { ...pollution };
}

/**
 * État des favoris (NGXS), sur le même modèle que AuthState.
 * - name 'favorites' : sa clé dans le store, et dans le localStorage (StoragePlugin, app.config.ts) ;
 * - immutabilité stricte : jamais de push() ni de splice(), chaque action crée un NOUVEAU tableau.
 */
@State<FavoritesStateModel>({ name: 'favorites', defaults: { items: [] } })
@Injectable()
export class FavoritesState {
  // ----- Sélecteurs (lecture seule, mémorisés) -----

  @Selector()
  static favorites(state: FavoritesStateModel): Pollution[] {
    return state.items;
  }

  /** Nombre de favoris : le badge du menu. */
  @Selector()
  static countFavorites(state: FavoritesStateModel): number {
    return state.items.length;
  }

  /** « Cette pollution est-elle en favori ? » : renvoie une fonction, comme AuthState.canManage. */
  @Selector()
  static isFavorite(state: FavoritesStateModel): (pollutionId: number | string | undefined) => boolean {
    return (pollutionId) => state.items.some((item) => sameId(item.id, pollutionId));
  }

  // ----- Actions (écriture) -----

  @Action(AddFavorite)
  add(ctx: StateContext<FavoritesStateModel>, { pollution }: AddFavorite): void {
    const { items } = ctx.getState();
    if (pollution.id == null || items.some((item) => sameId(item.id, pollution.id))) return; // pas de doublon
    ctx.patchState({ items: [...items, toFavorite(pollution)] });
  }

  @Action(RemoveFavorite)
  remove(ctx: StateContext<FavoritesStateModel>, { pollutionId }: RemoveFavorite): void {
    ctx.patchState({ items: ctx.getState().items.filter((item) => !sameId(item.id, pollutionId)) });
  }

  /** Ne refait pas le travail : délègue à AddFavorite ou à RemoveFavorite. */
  @Action(ToggleFavorite)
  toggle(ctx: StateContext<FavoritesStateModel>, { pollution }: ToggleFavorite) {
    const present = ctx.getState().items.some((item) => sameId(item.id, pollution.id));
    return ctx.dispatch(present ? new RemoveFavorite(pollution.id!) : new AddFavorite(pollution));
  }

  @Action(ClearFavorites)
  clear(ctx: StateContext<FavoritesStateModel>): void {
    ctx.setState({ items: [] });
  }

  @Action(SyncFavorites)
  sync(ctx: StateContext<FavoritesStateModel>, { pollutions }: SyncFavorites): void {
    const items = ctx
      .getState()
      .items.map((item) => pollutions.find((pollution) => sameId(pollution.id, item.id)))
      .filter((pollution) => pollution !== undefined) // supprimée du site depuis
      .map(toFavorite);
    ctx.patchState({ items });
  }
}
