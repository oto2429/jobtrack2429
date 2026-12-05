import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../../core/auth/auth.service';
import { JobListItem } from '../../../core/models';
import { formatSalary, slugify, yearsRange } from '../../../core/utils/format';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { CompanyAvatar } from '../company-avatar/company-avatar';

@Component({
  selector: 'app-job-card',
  imports: [RouterLink, TranslatePipe, RelativeTimePipe, CompanyAvatar],
  templateUrl: './job-card.html',
  styleUrl: './job-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobCard {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  readonly job = input.required<JobListItem>();
  /** Small version for the side panel and similar jobs (no actions). */
  readonly compact = input(false);

  readonly saveToggle = output<JobListItem>();
  readonly deleteRequested = output<JobListItem>();

  protected readonly link = computed(() => ['/jobs', this.job().id, slugify(this.job().title)]);
  protected readonly salary = computed(() => {
    const j = this.job();
    return formatSalary(j.salaryMin, j.salaryMax, j.currency);
  });
  protected readonly years = computed(() => yearsRange(this.job().minYears, this.job().maxYears));
  protected readonly canApply = computed(() => this.job().status === 'Active');

  /** The whole card opens the job; links and buttons inside keep their own behavior. */
  protected open(event: Event): void {
    if ((event.target as HTMLElement).closest('a, button')) return;
    void this.router.navigate(this.link());
  }

  protected save(event: Event): void {
    event.stopPropagation();
    this.saveToggle.emit(this.job());
  }

  protected remove(event: Event): void {
    event.stopPropagation();
    this.deleteRequested.emit(this.job());
  }

  /** Apply opens the job page with the form. Guests go to login first and come back to it. */
  protected apply(event: Event): void {
    event.stopPropagation();
    const job = this.job();
    if (!this.auth.hasValidSession()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: `/jobs/${job.id}?apply=1`, reason: 'action' },
      });
      return;
    }
    void this.router.navigate(this.link(), { queryParams: { apply: 1 } });
  }
}
