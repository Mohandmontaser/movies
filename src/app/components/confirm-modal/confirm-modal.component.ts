import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" (click)="cancelled.emit()">
      <div
        class="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        (click)="$event.stopPropagation()"
      >
        <h2 id="confirm-title" class="modal-title">إعداد لعبة جديدة</h2>
        <p class="modal-desc">
          اختار مدة كل دور. هيتصفّر سكور الفريقين وتبدأ اللعبة بخلطة أفلام جديدة.
        </p>

        <div class="duration-options" role="group" aria-label="مدة كل دور">
          <button
            type="button"
            class="duration-option"
            [class.selected]="selectedDuration() === 60"
            [attr.aria-pressed]="selectedDuration() === 60"
            (click)="durationChange.emit(60)"
          >
            <strong>60</strong>
            <span>ثانية</span>
          </button>
          <button
            type="button"
            class="duration-option"
            [class.selected]="selectedDuration() === 90"
            [attr.aria-pressed]="selectedDuration() === 90"
            (click)="durationChange.emit(90)"
          >
            <strong>90</strong>
            <span>ثانية</span>
          </button>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-confirm" (click)="confirmed.emit()">
            ابدأ اللعبة
          </button>
          <button type="button" class="btn-cancel" (click)="cancelled.emit()">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(31, 36, 48, 0.42);
      backdrop-filter: blur(4px);
      display: grid;
      place-items: center;
      padding: 1rem;
    }

    .modal-box {
      width: 100%;
      max-width: 380px;
      background: var(--bg-surface);
      border: 1px solid var(--border-soft);
      border-radius: 22px;
      padding: 1.4rem;
      box-shadow: var(--shadow-card);
      text-align: center;
    }

    .modal-title {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--text-main);
    }

    .modal-desc {
      margin: 0.55rem 0 1.2rem;
      font-size: 0.94rem;
      font-weight: 600;
      color: var(--text-muted);
      line-height: 1.55;
    }

    .duration-options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.65rem;
      margin-bottom: 1.15rem;
    }

    .duration-option {
      min-height: 62px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      border: 1.5px solid var(--border-soft);
      border-radius: 14px;
      background: var(--bg-surface);
      color: var(--text-main);
      font: inherit;
      cursor: pointer;
    }

    .duration-option strong { font-size: 1.2rem; font-weight: 800; }
    .duration-option span { font-size: 0.88rem; font-weight: 700; color: var(--text-muted); }
    .duration-option.selected {
      border-color: var(--team1-color);
      background: var(--team1-soft);
      color: var(--team1-color);
    }
    .duration-option.selected span { color: inherit; }

    .modal-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.65rem;
    }

    .btn-confirm,
    .btn-cancel {
      border-radius: 12px;
      padding: 0.72rem 1rem;
      font-size: 0.94rem;
      font-weight: 800;
      border: none;
    }

    .btn-confirm {
      background: var(--danger-color);
      color: #ffffff;
    }

    .btn-cancel {
      background: var(--bg-subtle);
      color: var(--text-main);
    }
  `,
})
export class ConfirmModalComponent {
  readonly selectedDuration = input.required<number>();
  readonly durationChange = output<number>();
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.cancelled.emit();
  }
}
