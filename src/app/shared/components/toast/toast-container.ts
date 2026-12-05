import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.kind" role="status">
          <span>{{ t.text }}</span>
          <button type="button" class="toast__close" [attr.aria-label]="'toast.close' | translate" (click)="toast.dismiss(t.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; right: 16px; bottom: 16px; z-index: var(--z-toast); display: grid; gap: 8px; width: min(380px, calc(100vw - 32px)); }
    .toast { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 12px 14px; border-radius: var(--radius-md); background: var(--color-surface); border: 1px solid var(--color-border); border-left-width: 4px; box-shadow: var(--shadow-pop); font-size: var(--text-sm); }
    .toast--success { border-left-color: var(--color-success-text); }
    .toast--error { border-left-color: var(--color-danger); }
    .toast--info { border-left-color: var(--color-primary); }
    .toast__close { border: 0; background: transparent; color: var(--color-text-muted); font-size: 18px; line-height: 1; cursor: pointer; }
  `,
})
export class ToastContainer {
  protected readonly toast = inject(ToastService);
}
