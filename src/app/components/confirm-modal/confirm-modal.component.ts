import { ChangeDetectionStrategy, Component, HostListener, output } from '@angular/core';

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
        <h2 id="confirm-title" class="modal-title">بدء لعبة جديدة؟</h2>
        <p class="modal-desc">
          هيتصفّر سكور الفريقين وتبدأ اللعبة من الأول بخلطة أفلام جديدة.
        </p>

        <div class="modal-actions">
          <button type="button" class="btn-confirm" (click)="confirmed.emit()">
            أيوه، صفّر وابدأ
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
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.cancelled.emit();
  }
}
