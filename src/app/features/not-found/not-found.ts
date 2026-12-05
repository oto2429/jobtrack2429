import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card box">
      <h1>{{ 'notFound.title' | translate }}</h1>
      <a class="btn btn--primary" routerLink="/">{{ 'notFound.back' | translate }}</a>
    </section>
  `,
  styles: `.box { padding: 32px; display: grid; gap: 16px; justify-items: start; }`,
})
export class NotFoundPage {}
