import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TEAM_LABELS, TeamId } from '../../constants/game.constants';

@Component({
  selector: 'app-scoreboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="top-header">
      <div class="brand-row">
        <div class="brand">
          <span class="brand-badge" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
              <rect x="3" y="9" width="22" height="15" rx="3.5" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.1"/>
              <path d="M4 9L6.5 4H24L21.5 9" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
              <path d="M10.5 4L8.5 9M16.5 4L14.5 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M12 13.5L17.5 16.5L12 19.5V13.5Z" fill="currentColor"/>
            </svg>
          </span>
          <h1 class="brand-title">خمّن الفيلم</h1>
        </div>

        <div class="header-actions">
          <span class="deck-pill" title="الأفلام المتبقية في اللعبة">
            <span class="deck-dot" aria-hidden="true"></span>
            {{ remainingCount() }} / {{ totalCount() }}
          </span>
          <button type="button" class="new-game-btn" (click)="newGameRequested.emit()">
            لعبة جديدة
          </button>
        </div>
      </div>

      <div class="teams-grid" role="region" aria-label="نتيجة الفريقين">
        <div
          class="team-card team1"
          [class.active]="activeTeam() === 'team1'"
          [attr.aria-current]="activeTeam() === 'team1' ? 'true' : null"
        >
          <div class="team-accent" aria-hidden="true"></div>
          <div class="team-info">
            <div class="team-name">{{ team1Label }}</div>
            @if (activeTeam() === 'team1') {
              <span class="turn-pill">
                <span class="pulse-dot" aria-hidden="true"></span>
                {{ turnBadgeText() }}
              </span>
            } @else {
              <span class="wait-label">في الانتظار</span>
            }
          </div>
          <div class="team-score" aria-label="نقاط الفريق الأول">{{ team1Score() }}</div>
        </div>

        <div
          class="team-card team2"
          [class.active]="activeTeam() === 'team2'"
          [attr.aria-current]="activeTeam() === 'team2' ? 'true' : null"
        >
          <div class="team-accent" aria-hidden="true"></div>
          <div class="team-info">
            <div class="team-name">{{ team2Label }}</div>
            @if (activeTeam() === 'team2') {
              <span class="turn-pill">
                <span class="pulse-dot" aria-hidden="true"></span>
                {{ turnBadgeText() }}
              </span>
            } @else {
              <span class="wait-label">في الانتظار</span>
            }
          </div>
          <div class="team-score" aria-label="نقاط الفريق التاني">{{ team2Score() }}</div>
        </div>
      </div>
    </header>
  `,
  styles: `
    :host { display: block; width: 100%; }
    .top-header { width: 100%; display: flex; flex-direction: column; gap: 0.75rem; }

    .brand-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .brand { display: flex; align-items: center; gap: 0.6rem; }

    .brand-badge {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: linear-gradient(145deg, #ffffff, #f2ede2);
      border: 1px solid var(--border-soft);
      color: #1b2232;
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-soft);
    }

    .brand-title {
      margin: 0;
      font-size: 1.38rem;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.01em;
      color: var(--text-main);
    }

    .header-actions { display: flex; align-items: center; gap: 0.5rem; }

    .deck-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      background: rgba(255, 255, 255, 0.75);
      border: 1px solid var(--border-soft);
      padding: 0.32rem 0.7rem;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
    }

    .deck-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--text-muted);
      opacity: 0.55;
    }

    .new-game-btn {
      border: 1px solid var(--border-soft);
      background: var(--bg-surface);
      color: var(--text-main);
      padding: 0.42rem 0.9rem;
      border-radius: 11px;
      font-size: 0.84rem;
      font-weight: 700;
      box-shadow: var(--shadow-soft);
      transition: background-color 0.16s ease, transform 0.12s ease, border-color 0.16s ease;
    }

    .new-game-btn:hover { background: #fbf9f4; border-color: #cfc6b5; }
    .new-game-btn:active { transform: scale(0.97); }

    .teams-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }

    .team-card {
      position: relative;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.85);
      border: 1.5px solid var(--border-soft);
      border-radius: 18px;
      padding: 0.72rem 1rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.6rem;
      box-shadow: var(--shadow-soft);
      transition: border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease, opacity 0.25s ease, transform 0.25s ease;
      opacity: 0.72;
    }

    .team-accent {
      position: absolute;
      top: 0;
      bottom: 0;
      inset-inline-start: 0;
      width: 4px;
      background: transparent;
      transition: background-color 0.25s ease;
    }

    .team-card.active {
      opacity: 1;
      transform: translateY(-1px);
    }

    .team1.active {
      background: linear-gradient(135deg, #ffffff 0%, var(--team1-soft) 100%);
      border-color: var(--team1-color);
      box-shadow: 0 12px 26px -16px rgba(38, 89, 216, 0.65);
    }
    .team1.active .team-accent { background: var(--team1-color); }

    .team2.active {
      background: linear-gradient(135deg, #ffffff 0%, var(--team2-soft) 100%);
      border-color: var(--team2-color);
      box-shadow: 0 12px 26px -16px rgba(194, 85, 45, 0.65);
    }
    .team2.active .team-accent { background: var(--team2-color); }

    .team-info { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
    .team-name { font-size: 1rem; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .turn-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.32rem;
      font-size: 0.72rem;
      font-weight: 800;
      padding: 0.12rem 0.55rem;
      border-radius: 999px;
      width: fit-content;
    }

    .team1 .turn-pill { background: var(--team1-color); color: #fff; }
    .team2 .turn-pill { background: var(--team2-color); color: #fff; }
    .wait-label { font-size: 0.73rem; font-weight: 600; color: var(--text-muted); }

    .pulse-dot { width: 6px; height: 6px; border-radius: 50%; background: #fff; animation: pulseDot 1.3s ease-in-out infinite; }

    .team-score {
      min-width: 2.2rem;
      text-align: center;
      font-size: 1.95rem;
      font-weight: 800;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--text-main);
      flex-shrink: 0;
    }

    .team1.active .team-score { color: var(--team1-color); }
    .team2.active .team-score { color: var(--team2-color); }

    @keyframes pulseDot {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.35); opacity: 0.55; }
    }

    @media (max-width: 520px) {
      .brand-title { font-size: 1.2rem; }
      .deck-pill { font-size: 0.72rem; padding: 0.28rem 0.55rem; }
      .team-card { padding: 0.62rem 0.82rem; border-radius: 15px; }
      .team-name { font-size: 0.9rem; }
      .team-score { font-size: 1.65rem; }
    }
  `,
})
export class ScoreboardComponent {
  readonly team1Score = input.required<number>();
  readonly team2Score = input.required<number>();
  readonly activeTeam = input.required<TeamId>();
  readonly turnBadgeText = input<string>('الدور عليه');
  readonly remainingCount = input.required<number>();
  readonly totalCount = input.required<number>();

  readonly newGameRequested = output<void>();

  protected readonly team1Label = TEAM_LABELS.team1;
  protected readonly team2Label = TEAM_LABELS.team2;
}
