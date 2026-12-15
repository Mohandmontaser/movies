import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import {
  ROUND_DURATION_SECONDS,
  STORAGE_KEY,
  TIMER_URGENT_SECONDS,
  TIMER_WARNING_SECONDS,
  TeamId,
} from '../constants/game.constants';
import { MOVIES, Movie } from '../data/movies';
import { SoundService } from './sound.service';

export type RoundPhase = 'ready' | 'peeking' | 'playing' | 'round-end' | 'deck-finished';
export type RoundOutcome = 'guessed' | 'surrendered' | 'timeout';

interface PersistedState {
  team1Score: number;
  team2Score: number;
  currentTeam: TeamId;
  usedMovieIds: string[];
  roundDurationSeconds?: number;
}

@Injectable({ providedIn: 'root' })
export class GameService implements OnDestroy {
  private readonly sound = inject(SoundService);

  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private roundStartedAt = 0;
  private lastTickSecond = -1;
  private lastUrgentStep = -1;
  private readonly preloadedUrls = new Set<string>();

  readonly totalMoviesCount = MOVIES.length;
  readonly roundDurationSeconds = signal<number>(ROUND_DURATION_SECONDS);
  readonly hasSavedGame = signal(false);

  readonly team1Score = signal<number>(0);
  readonly team2Score = signal<number>(0);
  readonly currentTeam = signal<TeamId>('team1');
  readonly roundOwnerTeam = signal<TeamId>('team1');
  readonly phase = signal<RoundPhase>('ready');
  readonly roundOutcome = signal<RoundOutcome | null>(null);
  readonly usedMovieIds = signal<string[]>([]);
  readonly deck = signal<Movie[]>([]);
  readonly currentMovie = signal<Movie | null>(null);
  readonly remainingMs = signal<number>(this.roundDurationSeconds() * 1000);
  readonly isLongPressPeeking = signal<boolean>(false);

  readonly remainingSeconds = computed(() => Math.ceil(this.remainingMs() / 1000));
  readonly timerProgress = computed(() => {
    const totalMs = this.roundDurationSeconds() * 1000;
    return totalMs > 0 ? Math.max(0, Math.min(1, this.remainingMs() / totalMs)) : 0;
  });
  readonly isWarning = computed(
    () =>
      this.phase() === 'playing' &&
      this.remainingSeconds() <= TIMER_WARNING_SECONDS &&
      this.remainingSeconds() > 0,
  );
  readonly isUrgent = computed(
    () =>
      this.phase() === 'playing' &&
      this.remainingSeconds() <= TIMER_URGENT_SECONDS &&
      this.remainingSeconds() > 0,
  );
  readonly playedMoviesCount = computed(() => this.usedMovieIds().length);
  readonly remainingMoviesCount = computed(() =>
    Math.max(0, this.totalMoviesCount - this.usedMovieIds().length),
  );
  readonly nextMovie = computed<Movie | null>(() => {
    const items = this.deck();
    return items.length > 1 ? items[1] : null;
  });

  constructor() {
    this.restoreState();
    this.initializeDeckFromUsed();
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  /** Flips the face-down card to reveal the movie title & poster before starting. */
  revealCardBeforeStart(): void {
    this.sound.unlock();
    if (this.phase() !== 'ready' || !this.currentMovie()) return;
    this.sound.playFlip();
    this.phase.set('peeking');
    this.preloadUpcomingPosters();
  }

  /** Flips the card back down and starts the countdown timer. */
  startRound(): void {
    this.sound.unlock();
    if (this.phase() !== 'peeking' || !this.currentMovie()) return;

    this.sound.playFlip();
    this.isLongPressPeeking.set(false);
    this.roundOutcome.set(null);
    this.roundOwnerTeam.set(this.currentTeam());
    this.phase.set('playing');
    this.startTimer();
  }

  /** Lets the active actor peek at the movie while holding down on the card. */
  setLongPressPeeking(active: boolean): void {
    if (this.phase() !== 'playing') {
      this.isLongPressPeeking.set(false);
      return;
    }
    this.isLongPressPeeking.set(active);
  }

  /** Active team guessed the movie: +1 point, stops timer, shows movie, advances turn. */
  markGuessed(): void {
    this.sound.unlock();
    if (this.phase() !== 'playing') return;
    this.finishRound('guessed', true);
    this.sound.playSuccess();
  }

  /** Active team surrendered: 0 points, stops timer, shows movie, advances turn. */
  markSurrendered(): void {
    this.sound.unlock();
    if (this.phase() !== 'playing') return;
    this.finishRound('surrendered', false);
    this.sound.playSurrender();
  }

  /** Moves from the round result screen to the next team's face-down card. */
  prepareNextTurn(): void {
    this.sound.unlock();
    if (this.phase() !== 'round-end') return;

    const remainingDeck = this.deck().slice(1);
    this.deck.set(remainingDeck);
    this.roundOutcome.set(null);
    this.remainingMs.set(this.roundDurationSeconds() * 1000);
    this.isLongPressPeeking.set(false);

    if (remainingDeck.length === 0) {
      this.currentMovie.set(null);
      this.phase.set('deck-finished');
      return;
    }

    this.currentMovie.set(remainingDeck[0]);
    this.phase.set('ready');
    this.preloadUpcomingPosters();
  }

  /** Reshuffles all movies after the full deck has been played. */
  restartDeck(): void {
    this.sound.unlock();
    this.stopTimer();
    this.usedMovieIds.set([]);
    this.roundOutcome.set(null);
    this.isLongPressPeeking.set(false);
    this.remainingMs.set(this.roundDurationSeconds() * 1000);

    const shuffled = this.shuffleMovies(MOVIES);
    this.deck.set(shuffled);
    this.currentMovie.set(shuffled[0] ?? null);
    this.phase.set(shuffled.length > 0 ? 'ready' : 'deck-finished');
    this.saveState();
    this.preloadUpcomingPosters();
  }

  /** Resets scores, turn, and movie deck for a completely new game. */
  resetGame(durationSeconds = ROUND_DURATION_SECONDS): void {
    this.sound.unlock();
    this.stopTimer();
    this.roundDurationSeconds.set(durationSeconds === 90 ? 90 : 60);
    this.team1Score.set(0);
    this.team2Score.set(0);
    this.currentTeam.set('team1');
    this.roundOwnerTeam.set('team1');
    this.usedMovieIds.set([]);
    this.roundOutcome.set(null);
    this.isLongPressPeeking.set(false);
    this.remainingMs.set(this.roundDurationSeconds() * 1000);

    const shuffled = this.shuffleMovies(MOVIES);
    this.deck.set(shuffled);
    this.currentMovie.set(shuffled[0] ?? null);
    this.phase.set(shuffled.length > 0 ? 'ready' : 'deck-finished');
    this.saveState();
    this.preloadUpcomingPosters();
  }

  private finishRound(outcome: RoundOutcome, awardPoint: boolean): void {
    this.stopTimer();
    this.isLongPressPeeking.set(false);

    const playingTeam = this.currentTeam();
    this.roundOwnerTeam.set(playingTeam);

    if (awardPoint) {
      if (playingTeam === 'team1') {
        this.team1Score.update((score) => score + 1);
      } else {
        this.team2Score.update((score) => score + 1);
      }
    }

    const movie = this.currentMovie();
    if (movie && !this.usedMovieIds().includes(movie.id)) {
      this.usedMovieIds.update((ids) => [...ids, movie.id]);
    }

    this.currentTeam.set(playingTeam === 'team1' ? 'team2' : 'team1');
    this.roundOutcome.set(outcome);
    this.phase.set('round-end');
    this.saveState();
  }

  private startTimer(): void {
    this.stopTimer();

    const totalMs = this.roundDurationSeconds() * 1000;
    this.roundStartedAt = Date.now();
    this.lastTickSecond = this.roundDurationSeconds() + 1;
    this.lastUrgentStep = -1;
    this.remainingMs.set(totalMs);

    this.timerIntervalId = setInterval(() => {
      if (this.phase() !== 'playing') {
        this.stopTimer();
        return;
      }

      const elapsedMs = Date.now() - this.roundStartedAt;
      const leftMs = Math.max(0, totalMs - elapsedMs);
      this.remainingMs.set(leftMs);

      if (leftMs <= 0) {
        this.stopTimer();
        this.finishRound('timeout', false);
        this.sound.playWhistle();
        return;
      }

      const leftSec = Math.ceil(leftMs / 1000);
      if (leftSec <= TIMER_WARNING_SECONDS && leftSec > TIMER_URGENT_SECONDS) {
        if (leftSec !== this.lastTickSecond) {
          this.lastTickSecond = leftSec;
          this.sound.playTick(false);
        }
      } else if (leftSec <= TIMER_URGENT_SECONDS && leftSec > 0) {
        // Accelerate audio ticks (~3x per second) during the final 3 seconds
        const urgentElapsedMs =
          elapsedMs - (this.roundDurationSeconds() - TIMER_URGENT_SECONDS) * 1000;
        const urgentStep = Math.floor(Math.max(0, urgentElapsedMs) / 330);
        if (urgentStep !== this.lastUrgentStep) {
          this.lastUrgentStep = urgentStep;
          this.lastTickSecond = leftSec;
          this.sound.playTick(true);
        }
      }
    }, 100);
  }

  private stopTimer(): void {
    if (this.timerIntervalId !== null) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
  }

  private initializeDeckFromUsed(): void {
    const usedSet = new Set(this.usedMovieIds());
    const remaining = MOVIES.filter((movie) => !usedSet.has(movie.id));
    const shuffled = this.shuffleMovies(remaining);
    this.deck.set(shuffled);

    if (shuffled.length === 0) {
      this.currentMovie.set(null);
      this.phase.set('deck-finished');
    } else {
      this.currentMovie.set(shuffled[0]);
      this.phase.set('ready');
      this.preloadUpcomingPosters();
    }
  }

  private preloadUpcomingPosters(): void {
    if (typeof Image === 'undefined') return;
    const targets = [this.currentMovie(), this.nextMovie()];
    for (const movie of targets) {
      if (!movie?.poster || this.preloadedUrls.has(movie.poster)) continue;
      this.preloadedUrls.add(movie.poster);
      const img = new Image();
      img.src = movie.poster;
    }
  }

  private shuffleMovies(source: readonly Movie[]): Movie[] {
    const copy = [...source];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private restoreState(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      this.hasSavedGame.set(true);
      if (parsed.roundDurationSeconds === 60 || parsed.roundDurationSeconds === 90) {
        this.roundDurationSeconds.set(parsed.roundDurationSeconds);
        this.remainingMs.set(parsed.roundDurationSeconds * 1000);
      }
      if (typeof parsed.team1Score === 'number' && parsed.team1Score >= 0) {
        this.team1Score.set(Math.floor(parsed.team1Score));
      }
      if (typeof parsed.team2Score === 'number' && parsed.team2Score >= 0) {
        this.team2Score.set(Math.floor(parsed.team2Score));
      }
      if (parsed.currentTeam === 'team1' || parsed.currentTeam === 'team2') {
        this.currentTeam.set(parsed.currentTeam);
        this.roundOwnerTeam.set(parsed.currentTeam);
      }
      if (Array.isArray(parsed.usedMovieIds)) {
        const validIds = new Set(MOVIES.map((m) => m.id));
        const filtered = parsed.usedMovieIds.filter(
          (id): id is string => typeof id === 'string' && validIds.has(id),
        );
        this.usedMovieIds.set([...new Set(filtered)]);
      }
    } catch {
      // Ignore corrupted localStorage payloads
    }
  }

  private saveState(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const payload: PersistedState = {
        team1Score: this.team1Score(),
        team2Score: this.team2Score(),
        currentTeam: this.currentTeam(),
        usedMovieIds: this.usedMovieIds(),
        roundDurationSeconds: this.roundDurationSeconds(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota/storage errors
    }
  }
}
