import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { ApiErrorService } from '../../../core/api/api-error.service';
import { toApiFailure } from '../../../core/api/api-error.util';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/ui/toast.service';
import { matchesControl, passwordRulesValidator } from '../../../core/validation/validators';
import { FieldError } from '../../../shared/components/field-error/field-error';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError],
  templateUrl: './register.html',
  styleUrl: '../auth-shared.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly errors = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, passwordRulesValidator]],
    confirmPassword: ['', [Validators.required, matchesControl('password')]],
  });

  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  private readonly passwordValue = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });

  /** Live password hint: 8+ chars, upper, lower, digit. */
  protected readonly rules = computed(() => {
    const v = this.passwordValue();
    return [
      { key: 'auth.rule8', ok: v.length >= 8 },
      { key: 'auth.ruleUpper', ok: /[A-Z]/.test(v) },
      { key: 'auth.ruleLower', ok: /[a-z]/.test(v) },
      { key: 'auth.ruleDigit', ok: /\d/.test(v) },
    ];
  });

  constructor() {
    // Re-check "passwords match" when the first password changes
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.confirmPassword.updateValueAndValidity());
  }

  protected submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    const body = this.form.getRawValue();

    this.auth
      .register(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          // No token yet: the emailed 6-digit code must be confirmed first
          this.auth.startVerification(body.email, body.password);
          this.toast.showKey('success', 'auth.registered');
          void this.router.navigate(['/verify-email'], { queryParamsHandling: 'preserve' });
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          const failure = toApiFailure(err);
          if (failure.code === 'VALIDATION_ERROR' && this.errors.applyFieldErrors(this.form, failure)) {
            return;
          }
          this.formError.set(this.errors.message(failure));
        },
      });
  }
}
