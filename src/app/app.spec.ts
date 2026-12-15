import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { ROUND_DURATION_SECONDS, STORAGE_KEY } from './constants/game.constants';
import { MOVIES } from './data/movies';
import { GameService } from './services/game.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should render the Arabic title and both teams', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('خمّن الفيلم');
    expect(compiled.textContent).toContain('الفريق الأول');
    expect(compiled.textContent).toContain('الفريق التاني');
  });

  it('should handle a full turn for team1 (flip, start, guessed) and team2 (flip, start, surrender)', async () => {
    const fixture = TestBed.createComponent(App);
    const game = TestBed.inject(GameService);
    await fixture.whenStable();

    expect(game.currentTeam()).toBe('team1');
    expect(game.phase()).toBe('ready');

    game.revealCardBeforeStart();
    expect(game.phase()).toBe('peeking');

    game.startRound();
    expect(game.phase()).toBe('playing');

    game.markGuessed();
    expect(game.phase()).toBe('round-end');
    expect(game.team1Score()).toBe(1);
    expect(game.team2Score()).toBe(0);
    expect(game.currentTeam()).toBe('team2');

    game.prepareNextTurn();
    expect(game.phase()).toBe('ready');
    expect(game.currentTeam()).toBe('team2');

    game.revealCardBeforeStart();
    game.startRound();
    game.markSurrendered();
    expect(game.phase()).toBe('round-end');
    expect(game.team2Score()).toBe(0);
    expect(game.currentTeam()).toBe('team1');

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    expect(saved.team1Score).toBe(1);
    expect(saved.team2Score).toBe(0);
  });

  it('should end the round on timeout and never repeat movies', () => {
    vi.useFakeTimers();
    const game = TestBed.inject(GameService);
    const seenIds = new Set<string>();

    const firstMovie = game.currentMovie();
    expect(firstMovie).toBeTruthy();
    seenIds.add(firstMovie!.id);

    game.revealCardBeforeStart();
    game.startRound();

    // Advance into the last 10 seconds (warning) and last 3 seconds (urgent)
    vi.advanceTimersByTime((ROUND_DURATION_SECONDS - 9) * 1000);
    expect(game.isWarning()).toBe(true);
    expect(game.isUrgent()).toBe(false);

    vi.advanceTimersByTime(7000);
    expect(game.isWarning()).toBe(true);
    expect(game.isUrgent()).toBe(true);

    vi.advanceTimersByTime(3000);

    expect(game.phase()).toBe('round-end');
    expect(game.roundOutcome()).toBe('timeout');
    expect(game.remainingSeconds()).toBe(0);
    expect(game.currentTeam()).toBe('team2');

    game.prepareNextTurn();
    const secondMovie = game.currentMovie();
    expect(secondMovie).toBeTruthy();
    expect(seenIds.has(secondMovie!.id)).toBe(false);
    expect(MOVIES.length).toBeGreaterThanOrEqual(60);

    vi.useRealTimers();
  });
});
