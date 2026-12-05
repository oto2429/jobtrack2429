import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Min 8 characters with an uppercase letter, a lowercase letter and a digit. */
export const passwordRulesValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const v = control.value as string;
  if (!v) return null;
  const ok = v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v);
  return ok ? null : { passwordRules: true };
};

/** The control value must equal the sibling control with this name. */
export function matchesControl(otherName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const other = control.parent?.get(otherName);
    return other && control.value !== other.value ? { passwordMismatch: true } : null;
  };
}
