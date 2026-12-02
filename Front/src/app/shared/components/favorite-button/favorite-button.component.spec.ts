import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideStore, Store } from '@ngxs/store';

import { ToastService } from '../../../core/services/toast.service';
import { ClearFavorites } from '../../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../../core/states/favorites/favorites.state';
import { Pollution } from '../../../features/pollutions/models/pollution.model';
import { FavoriteButtonComponent } from './favorite-button.component';

const pollution: Pollution = {
  id: 4, titre: 'Bidons au canal', type: 'Eau', description: '', dateObservation: '2026-11-02', lieu: 'Lyon', latitude: 45, longitude: 4,
};

describe('FavoriteButtonComponent', () => {
  let fixture: ComponentFixture<FavoriteButtonComponent>;
  let store: Store;
  const button = () => (fixture.nativeElement as HTMLElement).querySelector('button')!;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideStore([FavoritesState])] });
    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(FavoriteButtonComponent);
    fixture.componentRef.setInput('pollution', pollution);
    await fixture.whenStable();
  });

  it('should add, then remove the pollution, with a toast each time', async () => {
    const toast = vi.spyOn(TestBed.inject(ToastService), 'success');
    expect(button().title).toBe('Ajouter aux favoris');

    button().click();
    await fixture.whenStable();
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    expect(button().title).toBe('Retirer des favoris');
    expect(button().classList).toContain('active'); // étoile pleine
    expect(toast).toHaveBeenLastCalledWith('« Bidons au canal » ajoutée aux favoris.');

    button().click();
    await fixture.whenStable();
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
    expect(button().classList).not.toContain('active');
    expect(toast).toHaveBeenLastCalledWith('« Bidons au canal » retirée des favoris.');
  });

  it('should follow the store when the favorites change elsewhere', async () => {
    button().click();
    store.dispatch(new ClearFavorites());
    await fixture.whenStable();
    expect(button().classList).not.toContain('active');
  });
});
