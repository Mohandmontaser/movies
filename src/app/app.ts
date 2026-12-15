import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ConfirmModalComponent } from './components/confirm-modal/confirm-modal.component';
import { MovieCardComponent } from './components/movie-card/movie-card.component';
import { ScoreboardComponent } from './components/scoreboard/scoreboard.component';
import { TimerRingComponent } from './components/timer-ring/timer-ring.component';
import { TEAM_LABELS } from './constants/game.constants';
import { GameService } from './services/game.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ScoreboardComponent,
    TimerRingComponent,
    MovieCardComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly game = inject(GameService);
  protected readonly selectedDurationSeconds = signal(this.game.roundDurationSeconds());
  protected readonly showResetModal = signal(!this.game.hasSavedGame());

  protected readonly nextTeamLabel = computed(() => TEAM_LABELS[this.game.currentTeam()]);

  protected readonly turnBadgeText = computed(() =>
    this.game.phase() === 'round-end' ? 'الدور الجاي' : 'الدور عليه',
  );

  protected readonly isTimeout = computed(
    () => this.game.phase() === 'round-end' && this.game.roundOutcome() === 'timeout',
  );

  protected openResetConfirm(): void {
    this.selectedDurationSeconds.set(this.game.roundDurationSeconds());
    this.showResetModal.set(true);
  }

  protected confirmReset(): void {
    this.showResetModal.set(false);
    this.game.resetGame(this.selectedDurationSeconds());
  }

  protected cancelReset(): void {
    this.showResetModal.set(false);
  }
}
