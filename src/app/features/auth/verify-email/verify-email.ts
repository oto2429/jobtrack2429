import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { ApiErrorService } from '../../../core/api/api-error.service';
import { toApiFailure } from '../../../core/api/api-error.util';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/ui/toast.service';
import { safeReturnUrl } from '../../../core/utils/format';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyEmail {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly errors = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly indexes = Array.from({ length: CODE_LENGTH }, (_, i) => i);
  protected readonly digits = signal<string[]>(Array<string>(CODE_LENGTH).fill(''));
  protected readonly code = computed(() => this.digits().join(''));
  protected readonly complete = computed(() => /^\d{6}$/.test(this.code()));

  protected readonly submitting = signal(false);
  protected readonly resending = signal(false);
  protected readonly cooldown = signal(0);
  protected readonly message = signal<{ kind: 'error' | 'info'; text: string } | null>(null);

  protected readonly email = computed(() => this.auth.pending()?.email ?? '');
  /** After a page refresh the password is gone, so a new code can only come from the login page. */
  protected readonly canResend = computed(() => !!this.auth.pending()?.password);

  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly returnUrl = computed(() => safeReturnUrl(this.query().get('returnUrl')));

  private readonly boxes = viewChildren<ElementRef<HTMLInputElement>>('box');
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    if (!this.auth.pending()) {
      void this.router.navigate(['/login'], { queryParamsHandling: 'preserve' });
      return;
    }
    // A code was just emailed (register or login), so a resend must wait
    this.startCooldown();
    this.destroyRef.onDestroy(() => clearInterval(this.timer));
  }

  // ---- digit boxes
  protected onInput(index: number, event: Event): void {
    const el = event.target as HTMLInputElement;
    const clean = el.value.replace(/\D/g, '');
    if (clean.length > 1) {
      this.fill(clean, index); // whole code typed or autofilled into one box
      return;
    }
    this.setDigit(index, clean);
    el.value = clean;
    if (clean && index < CODE_LENGTH - 1) {
      this.focusBox(index + 1);
    }
  }

  protected onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      event.preventDefault();
      this.setDigit(index - 1, '');
      const prev = this.boxEl(index - 1);
      if (prev) prev.value = '';
      this.focusBox(index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      event.preventDefault();
      this.focusBox(index + 1);
    }
  }

  protected onPaste(index: number, event: ClipboardEvent): void {
    event.preventDefault();
    const clean = (event.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (clean) {
      this.fill(clean, clean.length === CODE_LENGTH ? 0 : index);
    }
  }

  protected onFocus(event: FocusEvent): void {
    (event.target as HTMLInputElement).select();
  }

  // ---- actions
  protected submit(): void {
    const pending = this.auth.pending();
    if (!pending || !this.complete() || this.submitting()) return;
    this.submitting.set(true);
    this.message.set(null);

    this.auth
      .confirmEmail({ email: pending.email, code: this.code() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.returnUrl());
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          // INVALID_CODE: the server message says how many attempts are left
          this.message.set({ kind: 'error', text: this.errors.message(toApiFailure(err)) });
        },
      });
  }

  /** Resend = POST /auth/login with the same credentials. It answers 403 and emails a new code. */
  protected resend(): void {
    const pending = this.auth.pending();
    if (!pending?.password || this.cooldown() > 0 || this.resending()) return;
    this.resending.set(true);
    this.message.set(null);

    this.auth
      .login({ email: pending.email, password: pending.password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // 200 means the email was confirmed in the meantime: the user is logged in now
        next: () => {
          void this.router.navigateByUrl(this.returnUrl());
        },
        error: (err: unknown) => {
          this.resending.set(false);
          const failure = toApiFailure(err);
          if (failure.code === 'EMAIL_NOT_CONFIRMED') {
            this.startCooldown();
            this.message.set({ kind: 'info', text: this.translate.instant('auth.codeSent') as string });
            this.toast.showKey('info', 'auth.codeSent');
          } else {
            this.message.set({ kind: 'error', text: this.errors.message(failure) });
          }
        },
      });
  }

  // ---- internals
  private startCooldown(): void {
    clearInterval(this.timer);
    this.cooldown.set(RESEND_COOLDOWN_SECONDS);
    this.timer = setInterval(() => {
      const next = Math.max(this.cooldown() - 1, 0);
      this.cooldown.set(next);
      if (next === 0) clearInterval(this.timer);
    }, 1000);
  }

  private setDigit(index: number, value: string): void {
    this.digits.update((d) => d.map((v, i) => (i === index ? value : v)));
  }

  private fill(clean: string, start: number): void {
    const next = [...this.digits()];
    for (let k = 0; k < clean.length && start + k < CODE_LENGTH; k++) {
      next[start + k] = clean.charAt(k);
    }
    this.digits.set(next);
    this.boxes().forEach((box, i) => {
      box.nativeElement.value = next[i] ?? '';
    });
    this.focusBox(Math.min(start + clean.length, CODE_LENGTH - 1));
  }

  private boxEl(index: number): HTMLInputElement | undefined {
    return this.boxes()[index]?.nativeElement;
  }

  private focusBox(index: number): void {
    this.boxEl(index)?.focus();
  }
}
