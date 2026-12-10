import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideStore, Store } from '@ngxs/store';

import { environment } from '../../../environments/environment';
import { ConfirmService } from '../../core/services/confirm.service';
import { AddFavorite } from '../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../core/states/favorites/favorites.state';
import { Pollution } from '../pollutions/models/pollution.model';
import { FavoritesComponent } from './favorites.component';

const base = { type: 'Eau', description: '', dateObservation: '2026-11-02', lieu: 'Lyon', latitude: 45, longitude: 4 } as const;
const canal: Pollution = { ...base, id: 1, titre: 'Bidons au canal', photoUrl: 'data:image/jpeg;base64,AAAA' };
const parc: Pollution = { ...base, id: 2, titre: 'Sacs au parc' };

describe('FavoritesComponent', () => {
  let store: Store;
  let http: HttpTestingController;
  let fixture: ComponentFixture<FavoritesComponent>;
  const text = () => (fixture.nativeElement as HTMLElement).textContent!;
  const request = () => http.expectOne(`${environment.apiUrl}/pollutions`);

  async function open(...favorites: Pollution[]): Promise<void> {
    store.dispatch(favorites.map((p) => new AddFavorite(p)));
    fixture = TestBed.createComponent(FavoritesComponent);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideStore([FavoritesState])],
    });
    store = TestBed.inject(Store);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should explain that there is no favorite, without calling the API', async () => {
    await open();
    expect(text()).toContain('Aucun favori enregistré');
    expect(text()).not.toContain('Vider tous mes favoris');
  });

  it('should show the stored favorites at once, then refresh them from the API', async () => {
    await open(canal, parc);
    expect(text()).toContain('Bidons au canal');
    expect(text()).toContain('2 favoris');

    request().flush([{ ...canal, statut: 'nettoyee' }]); // nettoyée depuis, et la n° 2 supprimée
    await fixture.whenStable();
    expect(text()).toContain('Nettoyée');
    expect(text()).not.toContain('Sacs au parc');
    expect(fixture.componentInstance.photo(store.selectSnapshot(FavoritesState.favorites)[0])).toBe(canal.photoUrl);
  });

  it('should keep the stored favorites when the API does not answer', async () => {
    await open(canal);
    request().error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(text()).toContain('Le serveur ne répond pas');
    expect(text()).toContain('Bidons au canal');
  });

  it('should clear the favorites only after confirmation', async () => {
    await open(canal, parc);
    request().flush([canal, parc]);
    const ask = vi.spyOn(TestBed.inject(ConfirmService), 'ask');

    ask.mockResolvedValue(false);
    await fixture.componentInstance.clear();
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(2);

    ask.mockResolvedValue(true);
    await fixture.componentInstance.clear();
    await fixture.whenStable();
    expect(text()).toContain('Aucun favori enregistré');
  });
});
