import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { TEAM_LABELS, TeamId } from '../../constants/game.constants';
import { Movie } from '../../data/movies';
import { RoundOutcome, RoundPhase } from '../../services/game.service';

@Component({
  selector: 'app-movie-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="deck-wrap">
      <div class="deck-layer deck-layer-2" aria-hidden="true"></div>
      <div class="deck-layer deck-layer-1" aria-hidden="true"></div>

      <div class="card-scene">
        <div
          class="card-3d"
          [class.flipped]="isFaceUp()"
          [class.pressing]="isHoldingPointer()"
          [class.interactive]="phase() === 'ready' || phase() === 'playing'"
          [attr.role]="phase() === 'ready' ? 'button' : null"
          [attr.tabindex]="phase() === 'ready' || phase() === 'playing' ? 0 : null"
          [attr.aria-label]="cardAriaLabel()"
          (click)="onCardClick()"
          (pointerdown)="onPointerDown($event)"
          (pointerup)="cancelHold()"
          (pointercancel)="cancelHold()"
          (pointerleave)="cancelHold()"
          (contextmenu)="$event.preventDefault()"
          (keydown)="onKeyDown($event)"
          (keyup)="onKeyUp($event)"
        >
          <!-- Face-down -->
          <div
            class="card-face card-back"
            [class.team1]="activeTeam() === 'team1'"
            [class.team2]="activeTeam() === 'team2'"
          >
            <div class="film-dots top-dots" aria-hidden="true"></div>
            <div class="back-frame" aria-hidden="true"></div>

            <div class="back-content">
              <span class="turn-tag">
                {{ phase() === 'playing' ? 'الدور شغال — ' + activeTeamLabel() : 'دور ' + activeTeamLabel() }}
              </span>

              <div class="emblem-circle" aria-hidden="true">
                <svg viewBox="0 0 64 64" width="44" height="44" fill="none">
                  <rect x="9" y="23" width="46" height="30" rx="6" stroke="currentColor" stroke-width="2.5" fill="currentColor" fill-opacity="0.1"/>
                  <path d="M11 23L15 11H53L49 23" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
                  <path d="M23 11L19 23M36 11L32 23M47 11L43 23" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                  <path d="M29 33L39 38.5L29 44V33Z" fill="currentColor"/>
                </svg>
              </div>

              @if (phase() === 'ready') {
                <div class="back-copy">
                  <h2 class="back-title">جاهز تمثّل؟</h2>
                  <p class="back-subtitle">اضغط على الكارت عشان تشوف اسم الفيلم</p>
                </div>
                <span class="action-pill">اكشف الفيلم</span>
              } @else if (phase() === 'playing') {
                <div class="back-copy">
                  <h2 class="back-title">مثّل من غير كلام!</h2>
                  <p class="back-subtitle">الوقت بيعد — خلّي فريقك يخمّن الفيلم</p>
                </div>
                <span class="hold-pill">اضغط مطوّلاً لو نسيت اسم الفيلم</span>
              }
            </div>

            <div class="film-dots bottom-dots" aria-hidden="true"></div>
          </div>

          <!-- Face-up -->
          <div class="card-face card-front">
            @if (movie(); as current) {
              @if (phase() === 'playing' && isLongPressPeeking()) {
                <div class="status-pill status-peek">نظرة سريعة — ارفع إيدك يرجع الكارت</div>
              } @else if (phase() === 'round-end') {
                <div class="status-pill" [class]="'status-pill status-' + (roundOutcome() ?? 'timeout')">
                  {{ outcomeMessage() }}
                </div>
              }

              <div class="poster-stage">
                @if (current.poster && !imageFailed()) {
                  <img
                    class="poster-img"
                    [src]="current.poster"
                    [alt]="'بوستر فيلم ' + current.title"
                    draggable="false"
                    (error)="onImageError()"
                  />
                } @else {
                  <div class="poster-fallback" aria-label="بطاقة بديلة للفيلم">
                    <span class="fallback-icon" aria-hidden="true">🎞️</span>
                    <div class="fallback-title">{{ current.title }}</div>
                    <div class="fallback-year">{{ current.year }}</div>
                  </div>
                }
              </div>

              <div class="movie-meta">
                <h2 class="movie-title">{{ current.title }}</h2>
                <span class="movie-year">{{ current.year }}</span>
              </div>

              @if (phase() === 'peeking') {
                <button
                  type="button"
                  class="start-btn"
                  [class.team1]="activeTeam() === 'team1'"
                  [class.team2]="activeTeam() === 'team2'"
                  (click)="$event.stopPropagation(); startRoundRequested.emit()"
                  (pointerdown)="$event.stopPropagation()"
                >
                  ابدأ التمثيل
                </button>
              }
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; width: 100%; max-width: 380px; }

    .deck-wrap { position: relative; width: 100%; padding-bottom: 10px; }

    .deck-layer {
      position: absolute;
      inset: 6px 10px 0;
      border-radius: 24px;
      background: #fcfaf5;
      border: 1px solid var(--border-soft);
      pointer-events: none;
    }

    .deck-layer-2 { inset: 10px 20px -4px; opacity: 0.7; }
    .deck-layer-1 { inset: 6px 10px 2px; opacity: 0.92; box-shadow: 0 10px 24px -14px rgba(27, 34, 50, 0.16); }

    .card-scene { position: relative; width: 100%; perspective: 1400px; }

    .card-3d {
      position: relative;
      width: 100%;
      height: 432px;
      transform-style: preserve-3d;
      transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .card-3d.interactive { cursor: pointer; }
    .card-3d.interactive:hover:not(.flipped) { transform: translateY(-2px); }
    .card-3d.pressing:not(.flipped) { transform: scale(0.98); }
    .card-3d.flipped { transform: rotateY(180deg); }
    .card-3d.flipped .card-back { visibility: hidden; transition: visibility 0s linear 0.6s; }
    .card-3d.flipped .card-front { visibility: visible; transition-delay: 0s; }

    .card-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: 24px;
      background: var(--bg-surface);
      border: 1px solid var(--border-soft);
      box-shadow: var(--shadow-card);
      overflow: hidden;
    }

    .card-back {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.6rem;
      text-align: center;
      visibility: visible;
    }

    .card-back.team1 { background: radial-gradient(circle at 50% 15%, #ffffff 0%, var(--team1-soft) 100%); color: var(--team1-color); }
    .card-back.team2 { background: radial-gradient(circle at 50% 15%, #ffffff 0%, var(--team2-soft) 100%); color: var(--team2-color); }

    .film-dots {
      position: absolute;
      left: 24px;
      right: 24px;
      height: 6px;
      opacity: 0.22;
      background-image: radial-gradient(circle, currentColor 2.2px, transparent 2.5px);
      background-size: 16px 6px;
      pointer-events: none;
    }
    .top-dots { top: 10px; }
    .bottom-dots { bottom: 10px; }

    .back-frame {
      position: absolute;
      inset: 22px 16px;
      border-radius: 16px;
      border: 1.5px solid currentColor;
      opacity: 0.14;
      pointer-events: none;
    }

    .back-content { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 0.9rem; }

    .turn-tag {
      background: #fff;
      border: 1.5px solid currentColor;
      color: currentColor;
      padding: 0.28rem 0.9rem;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 800;
    }

    .emblem-circle {
      width: 80px;
      height: 80px;
      border-radius: 22px;
      background: #fff;
      border: 1px solid var(--border-soft);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-soft);
    }

    .back-copy { display: flex; flex-direction: column; gap: 0.25rem; }
    .back-title { margin: 0; font-size: 1.48rem; font-weight: 800; color: var(--text-main); }
    .back-subtitle { margin: 0; font-size: 0.92rem; font-weight: 600; color: var(--text-muted); max-width: 24ch; }

    .action-pill {
      margin-top: 0.2rem;
      padding: 0.56rem 1.5rem;
      border-radius: 999px;
      font-size: 0.95rem;
      font-weight: 800;
      color: #fff;
      box-shadow: 0 10px 22px -10px rgba(0, 0, 0, 0.38);
    }

    .card-back.team1 .action-pill { background: var(--team1-color); }
    .card-back.team2 .action-pill { background: var(--team2-color); }

    .hold-pill {
      padding: 0.45rem 0.95rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      background: #fff;
      color: var(--text-main);
      border: 1px solid var(--border-soft);
    }

    .card-front {
      transform: rotateY(180deg);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.25rem 1.05rem 1.35rem;
      gap: 0.65rem;
      visibility: hidden;
      transition: visibility 0s linear 0.3s;
    }

    .status-pill { width: 100%; text-align: center; padding: 0.36rem 0.75rem; border-radius: 11px; font-size: 0.82rem; font-weight: 800; flex-shrink: 0; }
    .status-peek { background: var(--amber-soft); color: var(--amber-color); }
    .status-guessed { background: var(--success-bg); color: var(--success-color); }
    .status-surrendered { background: var(--amber-soft); color: var(--amber-color); }
    .status-timeout { background: var(--danger-soft); color: var(--danger-color); }

    .poster-stage {
      width: 100%;
      flex: 1;
      min-height: 0;
      border-radius: 16px;
      background: linear-gradient(160deg, #f6f2e9, #ece5d6);
      border: 1px solid var(--border-soft);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 0.55rem;
    }

    .poster-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 10px;
      box-shadow: 0 12px 24px -10px rgba(27, 34, 50, 0.3);
      pointer-events: none;
    }

    .poster-fallback {
      width: 100%;
      height: 100%;
      border-radius: 12px;
      background: linear-gradient(145deg, #faf7f0, #ebe4d5);
      border: 1.5px dashed #cfc5b1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1rem;
      gap: 0.35rem;
    }

    .fallback-icon { font-size: 2rem; }
    .fallback-title { font-size: 1.2rem; font-weight: 800; color: var(--text-main); }
    .fallback-year { font-size: 0.85rem; font-weight: 700; color: var(--text-muted); }

    .movie-meta { display: flex; align-items: center; justify-content: center; gap: 0.5rem; flex-wrap: wrap; text-align: center; flex-shrink: 0; }
    .movie-title { margin: 0; font-size: 1.26rem; font-weight: 800; line-height: 1.22; color: var(--text-main); }
    .movie-year { font-size: 0.8rem; font-weight: 700; color: var(--text-muted); background: var(--bg-subtle); padding: 0.14rem 0.55rem; border-radius: 999px; font-variant-numeric: tabular-nums; }

    .start-btn {
      width: 100%;
      border: none;
      border-radius: 14px;
      padding: 0.78rem 1.2rem;
      font-size: 1.02rem;
      font-weight: 800;
      color: #fff;
      flex-shrink: 0;
      box-shadow: 0 10px 20px -10px rgba(0, 0, 0, 0.35);
      transition: transform 0.12s ease, filter 0.16s ease;
    }

    .start-btn.team1 { background: var(--team1-color); }
    .start-btn.team2 { background: var(--team2-color); }
    .start-btn:hover { filter: brightness(0.95); }
    .start-btn:active { transform: scale(0.98); }

    @media (max-width: 839px) {
      .card-3d { height: 356px; }
      .movie-title { font-size: 1.15rem; }
    }
  `,
})
export class MovieCardComponent implements OnDestroy {
  readonly movie = input.required<Movie | null>();
  readonly phase = input.required<RoundPhase>();
  readonly activeTeam = input.required<TeamId>();
  readonly roundOwnerTeam = input.required<TeamId>();
  readonly roundOutcome = input<RoundOutcome | null>(null);
  readonly isLongPressPeeking = input<boolean>(false);

  readonly cardTappedToReveal = output<void>();
  readonly startRoundRequested = output<void>();
  readonly longPressChange = output<boolean>();

  protected readonly imageFailed = signal(false);
  protected readonly isHoldingPointer = signal(false);
  private holdTimeoutId: ReturnType<typeof setTimeout> | null = null;

  protected readonly isFaceUp = computed(() => {
    const p = this.phase();
    return p === 'peeking' || p === 'round-end' || (p === 'playing' && this.isLongPressPeeking());
  });

  protected readonly activeTeamLabel = computed(() => TEAM_LABELS[this.activeTeam()]);

  protected readonly outcomeMessage = computed(() => {
    const outcome = this.roundOutcome();
    const ownerLabel = TEAM_LABELS[this.roundOwnerTeam()];
    if (outcome === 'guessed') return `برافو! ${ownerLabel} عرف الفيلم (+1 نقطة)`;
    if (outcome === 'surrendered') return `${ownerLabel} استسلم — مفيش نقطة`;
    if (outcome === 'timeout') return 'الوقت خلص — مفيش نقطة';
    return '';
  });

  protected readonly cardAriaLabel = computed(() => {
    const p = this.phase();
    if (p === 'ready') return `كارت مقلوب لدور ${this.activeTeamLabel()}، اضغط لعرض الفيلم`;
    if (p === 'playing') return 'الكارت مقلوب، اضغط مطولاً لرؤية اسم الفيلم';
    return this.movie()?.title ?? 'كارت الفيلم';
  });

  constructor() {
    effect(() => {
      this.movie()?.id;
      this.imageFailed.set(false);
    });
  }

  ngOnDestroy(): void {
    this.clearHoldTimer();
  }

  protected onImageError(): void {
    this.imageFailed.set(true);
  }

  protected onCardClick(): void {
    if (this.phase() === 'ready') {
      this.cardTappedToReveal.emit();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.phase() !== 'playing') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    this.clearHoldTimer();
    this.isHoldingPointer.set(true);
    this.holdTimeoutId = setTimeout(() => {
      this.longPressChange.emit(true);
    }, 180);
  }

  protected cancelHold(): void {
    this.clearHoldTimer();
    this.isHoldingPointer.set(false);
    if (this.isLongPressPeeking()) {
      this.longPressChange.emit(false);
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (this.phase() === 'ready') {
      event.preventDefault();
      this.cardTappedToReveal.emit();
    } else if (this.phase() === 'playing' && !event.repeat) {
      event.preventDefault();
      this.longPressChange.emit(true);
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (this.phase() === 'playing') {
      event.preventDefault();
      this.cancelHold();
    }
  }

  private clearHoldTimer(): void {
    if (this.holdTimeoutId !== null) {
      clearTimeout(this.holdTimeoutId);
      this.holdTimeoutId = null;
    }
  }
}
