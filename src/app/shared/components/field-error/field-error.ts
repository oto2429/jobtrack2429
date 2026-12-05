import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { startWith, switchMap } from 'rxjs';

/** Shows the first validation error of a control (after touch or edit), translated. */
@Component({
  selector: 'app-field-error',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view(); as v) {
      <span class="field__error" role="alert">{{ v.text ?? (('validation.' + v.key) | translate: v.params) }}</span>
    }
  `,
})
export class FieldError {
  readonly control = input.required<AbstractControl>();

  // Re-evaluate on every control event (value, status, touched)
  private readonly tick = toSignal(
    toObservable(this.control).pipe(switchMap((c) => c.events.pipe(startWith(null)))),
    { initialValue: null },
  );

  protected readonly view = computed(() => {
    this.tick();
    const c = this.control();
    const errors = c.errors;
    if (!errors || !(c.touched || c.dirty)) return null;
    const first = Object.entries(errors)[0];
    if (!first) return null;
    const [key, value] = first;
    if (key === 'server' && typeof value === 'string') {
      return { key, text: value as string | undefined, params: undefined };
    }
    const params = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;
    return { key, text: undefined as string | undefined, params };
  });
}
