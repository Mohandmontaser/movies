import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TeamId } from '../../constants/game.constants';

@Component({
  selector: 'app-timer-ring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="timer-wrap"
      [class.warning]="isWarning()"
      [class.urgent]="isUrgent()"
      [class.timeout]="isTimeout()"
      [class.idle]="isIdle()"
      [class.team1]="activeTeam() === 'team1'"
      [class.team2]="activeTeam() === 'team2'"
      role="timer"
      [attr.aria-label]="'الوقت المتبقي ' + remainingSeconds() + ' ثانية'"
    >
      <svg class="ring-svg" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-track" cx="60" cy="60" r="50"></circle>
        <circle
          class="ring-progress"
          cx="60"
          cy="60"
          r="50"
          [style.stroke-dasharray]="circumference"
          [style.stroke-dashoffset]="dashOffset()"
        ></circle>
      </svg>

      <div class="ring-center">
        @if (isTimeout()) {
          <span class="timeout-text">الوقت خلص</span>
        } @else {
          <span class="seconds-value">{{ remainingSeconds() }}</span>
          <span class="seconds-unit">ثانية</span>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }

    .timer-wrap {
      position: relative;
      width: 124px;
      height: 124px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--bg-surface);
      box-shadow: var(--shadow-soft);
      border: 1px solid var(--border-soft);
      transition: background-color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease, opacity 0.25s ease;
    }

    .timer-wrap.idle {
      background: rgba(255, 255, 255, 0.85);
    }

    .ring-svg { width: 100%; height: 100%; transform: rotate(-90deg); }
    .ring-track { fill: none; stroke: var(--bg-subtle); stroke-width: 8; }
    .ring-progress {
      fill: none;
      stroke-width: 8;
      stroke-linecap: round;
      transition: stroke-dashoffset 0.12s linear, stroke 0.25s ease;
    }

    .timer-wrap.team1 .ring-progress { stroke: var(--team1-color); }
    .timer-wrap.team2 .ring-progress { stroke: var(--team2-color); }

    .timer-wrap.warning {
      background: var(--danger-soft);
      border-color: #fecaca;
      box-shadow: 0 12px 28px -10px rgba(214, 69, 69, 0.38);
    }

    .timer-wrap.warning .ring-track { stroke: #fee2e2; }
    .timer-wrap.warning .ring-progress { stroke: var(--danger-color); }

    .timer-wrap.urgent { animation: urgentPulse 0.4s ease-in-out infinite alternate; }
    .timer-wrap.timeout { background: var(--danger-soft); border-color: #fca5a5; }
    .timer-wrap.timeout .ring-track { stroke: #fecaca; }
    .timer-wrap.timeout .ring-progress { stroke: var(--danger-color); }

    .ring-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0.45rem;
    }

    .seconds-value {
      font-size: 2.15rem;
      font-weight: 800;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--text-main);
    }

    .timer-wrap.warning .seconds-value,
    .timer-wrap.warning .seconds-unit {
      color: var(--danger-color);
    }

    .seconds-unit { font-size: 0.72rem; font-weight: 700; color: var(--text-muted); margin-top: 0.14rem; }
    .timeout-text { font-size: 0.92rem; font-weight: 800; line-height: 1.25; color: var(--danger-color); }

    @keyframes urgentPulse {
      from { transform: scale(1); }
      to { transform: scale(1.06); }
    }

    @media (max-width: 839px) {
      .timer-wrap { width: 70px; height: 70px; }
      .ring-track, .ring-progress { stroke-width: 9; }
      .seconds-value { font-size: 1.35rem; }
      .seconds-unit { font-size: 0.58rem; margin-top: 0.05rem; }
      .timeout-text { font-size: 0.68rem; }
    }
  `,
})
export class TimerRingComponent {
  readonly remainingSeconds = input.required<number>();
  readonly progress = input.required<number>();
  readonly isWarning = input<boolean>(false);
  readonly isUrgent = input<boolean>(false);
  readonly isTimeout = input<boolean>(false);
  readonly isIdle = input<boolean>(false);
  readonly activeTeam = input.required<TeamId>();

  protected readonly circumference = 2 * Math.PI * 50;
  protected readonly dashOffset = computed(
    () => this.circumference * (1 - Math.max(0, Math.min(1, this.progress()))),
  );
}
