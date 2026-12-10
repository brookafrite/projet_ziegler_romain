import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';

import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { ClearFavorites, SyncFavorites } from '../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../core/states/favorites/favorites.state';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { PollutionThumbComponent } from '../../shared/components/pollution-thumb/pollution-thumb.component';
import { HighlightPollutionDirective } from '../../shared/directives/highlight-pollution.directive';
import { PollutionLevelPipe } from '../../shared/pipes/pollution-level.pipe';
import { Pollution, statutLabel } from '../pollutions/models/pollution.model';
import { PollutionService } from '../pollutions/services/pollution.service';

/**
 * Page « Mes favoris » (/favoris). Les favoris viennent du store (donc du localStorage) : ils
 * s'affichent tout de suite. L'API est ensuite interrogée pour les remettre à jour (statut…).
 */
@Component({
  selector: 'app-favorites',
  imports: [DatePipe, RouterLink, FavoriteButtonComponent, HighlightPollutionDirective, PollutionLevelPipe, PollutionThumbComponent],
  templateUrl: './favorites.component.html',
  styleUrl: './favorites.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesComponent implements OnInit {
  private readonly store = inject(Store);
  private readonly pollutionService = inject(PollutionService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);

  readonly favorites = this.store.selectSignal(FavoritesState.favorites);
  readonly count = this.store.selectSignal(FavoritesState.countFavorites);
  readonly statutLabel = statutLabel;

  /** Vrai si l'API n'a pas répondu : on affiche les favoris tels qu'ils étaient enregistrés. */
  readonly outdated = signal(false);

  /** Pollutions reçues de l'API : elles servent aussi à retrouver les photos, absentes du store. */
  private readonly fromApi = signal<readonly Pollution[]>([]);
  private readonly photos = computed(() => new Map(this.fromApi().map((p) => [p.id, p.photoUrl])));

  ngOnInit(): void {
    if (this.count() === 0) return; // rien à mettre à jour
    this.pollutionService.getAll().subscribe({
      next: (pollutions) => {
        const before = this.count();
        this.fromApi.set(pollutions);
        this.store.dispatch(new SyncFavorites(pollutions));
        const removed = before - this.count();
        if (removed > 0) {
          this.toastService.success(
            removed === 1
              ? 'Un favori a été retiré : son signalement a été supprimé.'
              : `${removed} favoris ont été retirés : leurs signalements ont été supprimés.`,
          );
        }
      },
      error: () => this.outdated.set(true),
    });
  }

  photo(pollution: Pollution): string | null {
    return this.photos().get(pollution.id) ?? pollution.photoUrl ?? null;
  }

  async clear(): Promise<void> {
    const count = this.count();
    const confirmed = await this.confirmService.ask({
      title: 'Vider tous vos favoris ?',
      message:
        (count > 1 ? `Vos ${count} favoris seront retirés` : 'Votre favori sera retiré') +
        ' de cette liste. Les signalements, eux, ne sont pas supprimés.',
      confirmLabel: 'Vider',
      danger: true,
    });
    if (!confirmed) return;
    this.store.dispatch(new ClearFavorites());
    this.toastService.success('Vos favoris ont été vidés.');
  }
}
