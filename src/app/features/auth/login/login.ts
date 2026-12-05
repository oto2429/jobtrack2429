import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ApiErrorService } from '../../../core/api/api-error.service';
import { toApiFailure } from '../../../core/api/api-error.util';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/ui/toast.service';
import { safeReturnUrl } from '../../../core/utils/format';
import { FieldError } from '../../../shared/components/field-error/field-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError],
  templateUrl: './login.html',
  styleUrl: '../auth-shared.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly errors = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly returnUrl = computed(() => safeReturnUrl(this.query().get('returnUrl')));

  /** "page": a protected page was opened. "action": a protected action (save, apply, post). */
  protected readonly banner = computed(() => {
    const reason = this.query().get('reason');
    if (reason === 'page') return 'auth.bannerPage';
    if (reason === 'action') return 'auth.bannerAction';
    return null;
  });

  protected submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    const { email, password } = this.form.getRawValue();

    this.auth
      .login({ email, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.returnUrl());
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          const failure = toApiFailure(err);
          if (failure.code === 'EMAIL_NOT_CONFIRMED') {
            // The backend already emailed a fresh code
            this.auth.startVerification(email, password);
            this.toast.showKey('info', 'errors.EMAIL_NOT_CONFIRMED');
            void this.router.navigate(['/verify-email'], { queryParamsHandling: 'preserve' });
            return;
          }
          if (failure.code === 'VALIDATION_ERROR' && this.errors.applyFieldErrors(this.form, failure)) {
            return;
          }
          this.formError.set(this.errors.message(failure));
        },
      });
  }
}
