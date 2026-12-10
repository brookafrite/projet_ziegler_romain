import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideStore, Store } from '@ngxs/store';

import { environment } from '../../../../environments/environment';
import { Pollution } from '../models/pollution.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { Login } from '../../../core/states/auth/auth.actions';
import { AuthState } from '../../../core/states/auth/auth.state';
import { AddFavorite } from '../../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../../core/states/favorites/favorites.state';
import { PollutionListComponent } from './pollution-list.component';

const base = { description: '', latitude: 45, longitude: 4, photoUrl: null };
const POLLUTIONS: Pollution[] = [
  { ...base, id: 1, titre: 'Bidons au canal', type: 'Chimique', dateObservation: '2026-10-02', lieu: 'Canal', indice: 75, auteurId: 7, statut: 'nettoyee' },
  { ...base, id: 2, titre: 'Sacs plastiques', type: 'Plastique', dateObservation: '2026-10-09', lieu: 'Parc', indice: 30, auteurId: 8 },
  { ...base, id: 3, titre: 'Gravats', type: 'Dépôt sauvage', dateObservation: '2026-09-21', lieu: 'Forêt', indice: null, auteurId: null },
];

describe('PollutionListComponent', () => {
  let fixture: ComponentFixture<PollutionListComponent>;
  let component: PollutionListComponent;

  /** Simule un critère présent dans l'adresse (?nom=valeur), comme le ferait le routeur. */
  function setQueryParam(name: string, value: string | undefined): void {
    fixture.componentRef.setInput(name, value);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PollutionListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideStore([AuthState, FavoritesState])],
    });
    fixture = TestBed.createComponent(PollutionListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges(); // déclenche ngOnInit, donc le GET
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/pollutions`)
      .flush(POLLUTIONS);
  });

  it('should list every pollution, most recent first', () => {
    expect(component.filtered().map((p) => p.id)).toEqual([2, 1, 3]);
  });

  it('should filter by type', () => {
    setQueryParam('type', 'Plastique');
    expect(component.filtered().map((p) => p.id)).toEqual([2]);
  });

  it('should filter by text, ignoring case and accents', () => {
    setQueryParam('recherche', 'CANAL');
    expect(component.filtered().map((p) => p.id)).toEqual([1]);
  });

  it('should filter by date range and combine criteria', () => {
    setQueryParam('du', '2026-10-01');
    expect(component.filtered().map((p) => p.id)).toEqual([2, 1]);

    setQueryParam('au', '2026-10-05');
    expect(component.filtered().map((p) => p.id)).toEqual([1]);
  });

  it('should filter by danger level, « Non évalué » included', () => {
    setQueryParam('niveau', 'elevee');
    expect(component.filtered().map((p) => p.id)).toEqual([1]);

    setQueryParam('niveau', 'non-evalue');
    expect(component.filtered().map((p) => p.id)).toEqual([3]);
  });

  it('should ignore an unknown level in the address', () => {
    setQueryParam('niveau', 'bidon');
    expect(component.filtered().length).toBe(3);
  });

  it('should sort by danger level, unevaluated pollutions last', () => {
    setQueryParam('tri', 'dangereuses');
    expect(component.filtered().map((p) => p.id)).toEqual([1, 2, 3]);

    setQueryParam('tri', 'moins-dangereuses');
    expect(component.filtered().map((p) => p.id)).toEqual([2, 1, 3]);
  });

  it('should sort oldest first', () => {
    setQueryParam('tri', 'anciennes');
    expect(component.filtered().map((p) => p.id)).toEqual([3, 1, 2]);
  });

  it('should keep the sort order when the filters are cleared', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    setQueryParam('tri', 'dangereuses');

    component.resetFilters();
    expect(navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { tri: 'dangereuses' } }));
  });

  it('should show only my pollutions when « Mes pollutions » is ticked', () => {
    // Utilisateur n° 7 connecté dans le store NGXS
    TestBed.inject(Store).dispatch(
      new Login({ id: 7, login: 'brook', nom: 'Ziegler', prenom: 'Romain', email: 'r@test.fr', role: 'utilisateur' }, 'jeton-de-test'),
    );

    setQueryParam('auteur', 'moi');
    expect(component.filtered().map((p) => p.id)).toEqual([1]);
  });

  it('should ignore « Mes pollutions » when nobody is logged in', () => {
    setQueryParam('auteur', 'moi');
    expect(component.filtered().length).toBe(3);
  });

  it('should filter by treatment status (no status = « signalee »)', () => {
    setQueryParam('statut', 'nettoyee');
    expect(component.filtered().map((p) => p.id)).toEqual([1]);

    setQueryParam('statut', 'signalee');
    expect(component.filtered().map((p) => p.id)).toEqual([2, 3]);
  });

  it('should write a criterion in the address, keeping the others', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    component.setFilter('type', 'Chimique');
    expect(navigate).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: { type: 'Chimique' },
      queryParamsHandling: 'merge',
    }));

    component.setFilter('type', ''); // « Tous les types » : le paramètre disparaît de l'adresse
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: { type: null } }));
  });

  describe('suppression d’une pollution mise en favori', () => {
    let store: Store;
    let http: HttpTestingController;
    const favoriteIds = () => store.selectSnapshot(FavoritesState.favorites).map((p) => p.id);

    beforeEach(() => {
      store = TestBed.inject(Store);
      http = TestBed.inject(HttpTestingController);
      store.dispatch([new AddFavorite(POLLUTIONS[0]), new AddFavorite(POLLUTIONS[1])]);
      // L'utilisateur répond « Supprimer » dans la fenêtre de confirmation
      vi.spyOn(TestBed.inject(ConfirmService), 'ask').mockResolvedValue(true);
    });

    it('should also remove it from the favorites store when the deletion succeeds', async () => {
      await component.remove(POLLUTIONS[0]);
      http.expectOne({ method: 'DELETE', url: `${environment.apiUrl}/pollutions/1` }).flush(null);

      expect(favoriteIds()).toEqual([2]); // l'autre favori est gardé
      expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    });

    it('should keep it in the favorites when the API refuses the deletion', async () => {
      await component.remove(POLLUTIONS[0]);
      http
        .expectOne({ method: 'DELETE', url: `${environment.apiUrl}/pollutions/1` })
        .flush({ message: 'Erreur' }, { status: 500, statusText: 'Server Error' });

      expect(favoriteIds()).toEqual([1, 2]);
    });
  });
});
