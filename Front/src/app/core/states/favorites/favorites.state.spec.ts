import { TestBed } from '@angular/core/testing';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';
import { provideStore, Store } from '@ngxs/store';

import { Pollution } from '../../../features/pollutions/models/pollution.model';
import { AddFavorite, ClearFavorites, RemoveFavorite, SyncFavorites, ToggleFavorite } from './favorites.actions';
import { FavoritesState } from './favorites.state';

const base = { type: 'Eau', description: '', dateObservation: '2026-11-02', lieu: 'Lyon', latitude: 45, longitude: 4 } as const;
const canal: Pollution = { ...base, id: 1, titre: 'Bidons au canal' };
const parc: Pollution = { ...base, id: 2, titre: 'Sacs au parc' };

describe('FavoritesState (NGXS)', () => {
  let store: Store;
  const ids = () => store.selectSnapshot(FavoritesState.favorites).map((p) => p.id);

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideStore([FavoritesState])] });
    store = TestBed.inject(Store);
  });

  it('should start empty', () => {
    expect(ids()).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
  });

  it('should add favorites without duplicates', () => {
    store.dispatch([new AddFavorite(canal), new AddFavorite(parc), new AddFavorite(canal)]);
    expect(ids()).toEqual([1, 2]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(2);
    expect(store.selectSnapshot(FavoritesState.isFavorite)(1)).toBe(true);
    expect(store.selectSnapshot(FavoritesState.isFavorite)(3)).toBe(false);
  });

  it('should ignore a pollution that has no id yet', () => {
    store.dispatch(new AddFavorite({ ...canal, id: undefined }));
    expect(ids()).toEqual([]);
  });

  it('should remove a favorite, by number or by text id', () => {
    store.dispatch([new AddFavorite(canal), new AddFavorite(parc)]);
    store.dispatch(new RemoveFavorite(1));
    expect(ids()).toEqual([2]);
    store.dispatch(new RemoveFavorite('2'));
    expect(ids()).toEqual([]);
  });

  it('should toggle: add, then remove', () => {
    store.dispatch(new ToggleFavorite(canal));
    expect(ids()).toEqual([1]);
    store.dispatch(new ToggleFavorite(canal));
    expect(ids()).toEqual([]);
  });

  it('should clear everything', () => {
    store.dispatch([new AddFavorite(canal), new AddFavorite(parc), new ClearFavorites()]);
    expect(ids()).toEqual([]);
  });

  it('should never change the previous array (immutability)', () => {
    store.dispatch(new AddFavorite(canal));
    const before = store.selectSnapshot(FavoritesState.favorites);
    store.dispatch(new AddFavorite(parc));
    expect(store.selectSnapshot(FavoritesState.favorites)).not.toBe(before);
    expect(before.length).toBe(1); // l'ancien tableau n'a pas bougé
  });

  it('should not copy an uploaded photo (base64), but keep an online address', () => {
    store.dispatch(new AddFavorite({ ...canal, photoUrl: 'data:image/jpeg;base64,AAAA' }));
    store.dispatch(new AddFavorite({ ...parc, photoUrl: 'https://exemple.fr/photo.jpg' }));
    expect(store.selectSnapshot(FavoritesState.favorites).map((p) => p.photoUrl)).toEqual([null, 'https://exemple.fr/photo.jpg']);
  });

  it('should refresh favorites from the API and drop deleted pollutions', () => {
    store.dispatch([new AddFavorite(canal), new AddFavorite(parc)]);
    store.dispatch(new SyncFavorites([{ ...canal, statut: 'nettoyee' }, { ...base, id: 9, titre: 'Autre' }]));
    expect(ids()).toEqual([1]); // la n° 2 n'existe plus, la n° 9 n'était pas en favori
    expect(store.selectSnapshot(FavoritesState.favorites)[0].statut).toBe('nettoyee');
  });
});

describe('FavoritesState persistence (StoragePlugin)', () => {
  const start = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideStore([FavoritesState], withNgxsStoragePlugin({ keys: ['favorites'] }))],
    });
    return TestBed.inject(Store);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('should find the favorites again after a page refresh (F5)', () => {
    start().dispatch(new AddFavorite(canal));
    // Un nouveau store, comme au rechargement de la page : il relit le localStorage
    expect(start().selectSnapshot(FavoritesState.favorites).map((p) => p.id)).toEqual([1]);
  });
});
