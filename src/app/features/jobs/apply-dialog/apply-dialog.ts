import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { ApiErrorService } from '../../../core/api/api-error.service';
import { ApiFailure, toApiFailure } from '../../../core/api/api-error.util';
import { ApplicationsApiService } from '../../../core/api/applications-api.service';
import { ProfileApiService } from '../../../core/api/profile-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { CV_ALLOWED_EXTENSIONS, CV_MAX_SIZE_BYTES, PHONE_PATTERN } from '../../../core/constants/app.constants';
import { JobId } from '../../../core/models';
import { ToastService } from '../../../core/ui/toast.service';
import { formatBytes } from '../../../core/utils/format';
import { FieldError } from '../../../shared/components/field-error/field-error';

const MOTIVATION_MAX = 2000;

@Component({
  selector: 'app-apply-dialog',
  imports: [ReactiveFormsModule, TranslatePipe, FieldError],
  templateUrl: './apply-dialog.html',
  styleUrl: './apply-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplyDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly profileApi = inject(ProfileApiService);
  private readonly applicationsApi = inject(ApplicationsApiService);
  private readonly errors = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly jobId = input.required<JobId>();
  readonly jobTitle = input.required<string>();
  readonly open = input(false);

  readonly closed = output<void>();
  /** Emitted when the application exists (just sent, or it already existed). */
  readonly applied = output<void>();

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly motivationMax = MOTIVATION_MAX;
  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    yearsOfExperience: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(60)]),
    motivation: ['', [Validators.required, Validators.maxLength(MOTIVATION_MAX)]],
  });

  protected readonly motivationLength = toSignal(
    this.form.controls.motivation.valueChanges.pipe(map((v) => v.length)),
    { initialValue: 0 },
  );

  protected readonly submitting = signal(false);
  protected readonly banner = signal<string | null>(null);

  // CV (optional)
  protected readonly file = signal<File | null>(null);
  protected readonly fileErrorKey = signal<string | null>(null);
  protected readonly fileServerError = signal<string | null>(null);
  protected readonly dragging = signal(false);
  protected readonly extensions = CV_ALLOWED_EXTENSIONS.join(',');
  protected readonly formatBytes = formatBytes;

  private prefilled = false;

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      if (this.open()) {
        if (!el.open) {
          el.showModal();
          untracked(() => this.prefill());
        }
      } else if (el.open) {
        el.close();
      }
    });
  }

  // ---- prefill: name and email come from the session at once, phone from GET /profile
  private prefill(): void {
    if (this.prefilled || !this.auth.hasValidSession()) return;
    this.prefilled = true;

    const user = this.auth.user();
    if (user) {
      this.form.patchValue({ firstName: user.firstName, lastName: user.lastName, email: user.email });
    }
    this.profileApi
      .get()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p) => {
          const c = this.form.controls;
          this.form.patchValue({
            firstName: c.firstName.dirty ? c.firstName.value : p.firstName,
            lastName: c.lastName.dirty ? c.lastName.value : p.lastName,
            email: c.email.dirty ? c.email.value : p.email,
            phone: c.phone.dirty ? c.phone.value : (p.phone ?? ''),
          });
        },
        error: () => {
          // prefill is a convenience only: the user can type everything
        },
      });
  }

  // ---- CV file
  protected chooseFile(): void {
    this.fileInput().nativeElement.click();
  }

  protected onFileChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.setFile(input.files?.[0] ?? null);
    input.value = ''; // allows choosing the same file again
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.setFile(event.dataTransfer?.files?.[0] ?? null);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected removeFile(): void {
    this.file.set(null);
    this.fileErrorKey.set(null);
    this.fileServerError.set(null);
  }

  private setFile(file: File | null): void {
    if (!file) return;
    this.fileServerError.set(null);
    const ext = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
    if (!(CV_ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
      this.fileErrorKey.set('validation.fileType');
      return;
    }
    if (file.size > CV_MAX_SIZE_BYTES) {
      this.fileErrorKey.set('validation.fileSize');
      return;
    }
    this.fileErrorKey.set(null);
    this.file.set(file);
  }

  // ---- dialog events
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (!this.submitting()) this.closed.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dlg().nativeElement && !this.submitting()) this.closed.emit();
  }

  // ---- submit
  protected submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.banner.set(null);
    const v = this.form.getRawValue();

    this.applicationsApi
      .apply(this.jobId(), {
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        yearsOfExperience: v.yearsOfExperience,
        motivation: v.motivation.trim(),
        cv: this.file(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.showKey('success', 'apply.success');
          this.applied.emit();
          this.closed.emit();
        },
        error: (err: unknown) => this.onError(toApiFailure(err)),
      });
  }

  private onError(failure: ApiFailure): void {
    this.submitting.set(false);

    if (failure.code === 'ALREADY_APPLIED') {
      // The job page switches to "Already applied"
      this.toast.show('error', this.errors.message(failure));
      this.applied.emit();
      this.closed.emit();
      return;
    }

    if (failure.code === 'VALIDATION_ERROR') {
      const onFields = this.errors.applyFieldErrors(this.form, failure);
      const cvMessage = Object.entries(failure.errors ?? {}).find(([name]) => name.toLowerCase() === 'cv')?.[1][0];
      if (cvMessage) this.fileServerError.set(cvMessage);
      if (onFields || cvMessage) return;
    }

    // CANNOT_APPLY_OWN_JOB, JOB_NOT_ACCEPTING_APPLICATIONS, JOB_NOT_FOUND, network...
    this.banner.set(this.errors.message(failure));
  }
}
