import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../../../core/ui/confirm.service';

/** Mounted once in the app shell. Uses the native <dialog> (focus trap, Esc, backdrop). */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="cd" (cancel)="$event.preventDefault(); confirm.answer(false)" (click)="onBackdrop($event)">
      @if (confirm.request(); as r) {
        <div class="cd__box" role="alertdialog" aria-labelledby="cd-title" aria-describedby="cd-msg">
          <h2 id="cd-title">{{ r.options.title }}</h2>
          <p id="cd-msg" class="text-muted">{{ r.options.message }}</p>
          <div class="cd__actions">
            <button type="button" class="btn btn--outline" (click)="confirm.answer(false)">{{ r.options.cancelLabel }}</button>
            <button
              type="button"
              class="btn"
              [class.btn--danger]="r.options.danger"
              [class.btn--primary]="!r.options.danger"
              (click)="confirm.answer(true)"
            >
              {{ r.options.confirmLabel }}
            </button>
          </div>
        </div>
      }
    </dialog>
  `,
  styles: `
    .cd { border: 0; padding: 0; background: transparent; color: var(--color-text); max-width: calc(100vw - 32px); }
    .cd::backdrop { background: var(--color-overlay); }
    .cd__box { width: min(440px, 100%); display: grid; gap: 12px; padding: 24px; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-pop); }
    .cd__actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      const open = this.confirm.request() !== null;
      if (open && !el.open) el.showModal();
      else if (!open && el.open) el.close();
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dlg().nativeElement) {
      this.confirm.answer(false);
    }
  }
}
