import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger: boolean;
}

export interface ConfirmKeys {
  titleKey: string;
  messageKey: string;
  params?: Record<string, unknown>;
  confirmKey?: string;
  danger?: boolean;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (answer: boolean) => void;
}

/** One reusable confirmation dialog for every destructive action. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly translate = inject(TranslateService);

  readonly request = signal<PendingConfirm | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    this.request()?.resolve(false);
    return new Promise<boolean>((resolve) => this.request.set({ options, resolve }));
  }

  /** Same as ask(), but with translation keys. Destructive by default. */
  askKeys(keys: ConfirmKeys): Promise<boolean> {
    const t = (key: string, params?: Record<string, unknown>) => this.translate.instant(key, params) as string;
    return this.ask({
      title: t(keys.titleKey, keys.params),
      message: t(keys.messageKey, keys.params),
      confirmLabel: t(keys.confirmKey ?? 'common.delete'),
      cancelLabel: t('common.cancel'),
      danger: keys.danger ?? true,
    });
  }

  answer(value: boolean): void {
    const current = this.request();
    if (!current) return;
    this.request.set(null);
    current.resolve(value);
  }
}
