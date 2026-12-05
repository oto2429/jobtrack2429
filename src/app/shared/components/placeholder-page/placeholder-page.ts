import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Stand-in for pages that are built in later phases. Lets you test routes and guards now. */
@Component({
  selector: 'app-placeholder-page',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card box">
      <h1>{{ titleKey() | translate }}</h1>
      <p class="text-muted">{{ 'placeholder.comingSoon' | translate }}</p>
    </section>
  `,
  styles: `.box { padding: 24px; display: grid; gap: 8px; }`,
})
export class PlaceholderPage {
  /** Bound from the route's data (withComponentInputBinding). */
  readonly titleKey = input<string>('app.name');
}
