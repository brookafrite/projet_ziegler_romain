import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Store } from '@ngxs/store';

import { ToastService } from '../../../core/services/toast.service';
import { ToggleFavorite } from '../../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../../core/states/favorites/favorites.state';
import { Pollution } from '../../../features/pollutions/models/pollution.model';

/**
 * Bouton étoile : ajoute la pollution aux favoris, ou l'en retire.
 * Étoile pleine = en favori. Il ne garde aucun état lui-même : il lit le store et y envoie
 * ToggleFavorite. Tous les boutons d'une même pollution restent donc toujours d'accord.
 * <app-favorite-button [pollution]="pollution" /> (icône seule), ou avec showLabel pour le texte.
 */
@Component({
  selector: 'app-favorite-button',
  templateUrl: './favorite-button.component.html',
  styleUrl: './favorite-button.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteButtonComponent {
  private readonly store = inject(Store);
  private readonly toastService = inject(ToastService);

  readonly pollution = input.required<Pollution>();
  /** Affiche aussi le texte à côté de l'étoile (page de détail). */
  readonly showLabel = input(false);

  private readonly isFavorite = this.store.selectSignal(FavoritesState.isFavorite);
  readonly active = computed(() => this.isFavorite()(this.pollution().id));
  readonly label = computed(() => (this.active() ? 'Retirer des favoris' : 'Ajouter aux favoris'));

  toggle(): void {
    const pollution = this.pollution();
    this.store.dispatch(new ToggleFavorite(pollution));
    this.toastService.success(
      this.active() ? `« ${pollution.titre} » ajoutée aux favoris.` : `« ${pollution.titre} » retirée des favoris.`,
    );
  }
}
