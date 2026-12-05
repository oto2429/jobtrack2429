import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly translate = inject(TranslateService);
  private nextId = 1;

  readonly toasts = signal<Toast[]>([]);

  /** Shows ready text (for example a server message). */
  show(kind: ToastKind, text: string, durationMs = 4500): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, kind, text }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  /** Shows a translated message by key. */
  showKey(kind: ToastKind, key: string, params?: Record<string, unknown>): void {
    this.show(kind, this.translate.instant(key, params) as string);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
