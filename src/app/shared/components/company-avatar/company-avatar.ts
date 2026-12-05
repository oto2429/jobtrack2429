import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Colored circle with the company's first letter (the API has no logos). */
@Component({
  selector: 'app-company-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="av" [style.background]="color()" [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.42" aria-hidden="true">{{ initial() }}</span>`,
  styles: `.av { display: inline-grid; place-items: center; flex: none; border-radius: 50%; color: #fff; font-weight: 700; }`,
})
export class CompanyAvatar {
  readonly name = input.required<string>();
  readonly size = input(44);

  protected readonly initial = computed(() => {
    const chars: string[] = Array.from(this.name().trim());
    return (chars[0] ?? '?').toUpperCase();
  });

  protected readonly color = computed(() => {
    let hash = 0;
    for (const ch of this.name()) {
      hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 360;
    }
    return `hsl(${hash}, 55%, 38%)`;
  });
}
