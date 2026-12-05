import { Injectable, inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { ApiFailure } from './api-error.util';

/** For these codes the server message carries useful data (e.g. attempts left), so it wins. */
const SERVER_MESSAGE_CODES = new Set(['INVALID_CODE']);

@Injectable({ providedIn: 'root' })
export class ApiErrorService {
  private readonly translate = inject(TranslateService);

  /** errors.<CODE> from the translation files, otherwise the server message. */
  message(failure: ApiFailure): string {
    if (SERVER_MESSAGE_CODES.has(failure.code) && failure.message) {
      return failure.message;
    }
    const key = `errors.${failure.code}`;
    const translated = this.translate.instant(key) as string;
    if (translated && translated !== key) {
      return translated;
    }
    return failure.message || (this.translate.instant('errors.UNKNOWN') as string);
  }

  /**
   * Puts server field errors on matching form controls (case-insensitive:
   * "FirstName" matches the control "firstName"). Returns true if any matched.
   */
  applyFieldErrors(form: FormGroup, failure: ApiFailure): boolean {
    if (!failure.errors) return false;
    const byName = new Map(Object.keys(form.controls).map((name) => [name.toLowerCase(), form.controls[name]]));
    let matched = false;
    for (const [field, messages] of Object.entries(failure.errors)) {
      const control = byName.get(field.toLowerCase());
      const first = messages[0];
      if (control && first) {
        control.setErrors({ server: first });
        control.markAsTouched();
        matched = true;
      }
    }
    return matched;
  }
}
