import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, of } from 'rxjs';

import { JobsApiService } from '../../../core/api/jobs-api.service';
import { ProfileApiService } from '../../../core/api/profile-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Analytics, FilterCounts, JOB_CATEGORIES, JobCategory, JobListItem } from '../../../core/models';
import { JobCard } from '../../../shared/components/job-card/job-card';

/** Right column: urgent jobs, most popular, categories and (for logged-in users) my activity. */
@Component({
  selector: 'app-side-panel',
  imports: [RouterLink, TranslatePipe, JobCard],
  templateUrl: './side-panel.html',
  styleUrl: './side-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidePanel {
  private readonly jobs = inject(JobsApiService);
  private readonly profile = inject(ProfileApiService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly counts = input<FilterCounts | null>(null);
  readonly selectedCategory = input<JobCategory | undefined>(undefined);
  readonly categoryPicked = output<JobCategory>();

  protected readonly categories = JOB_CATEGORIES;
  /** null = still loading */
  protected readonly urgent = signal<JobListItem[] | null>(null);
  protected readonly popular = signal<JobListItem[] | null>(null);
  protected readonly activity = signal<Analytics | null>(null);
  /** A guest never calls /profile/analytics (it would answer 401). An Admin has no use for it. */
  protected readonly showActivity = this.auth.hasValidSession() && !this.auth.isAdmin();

  constructor() {
    this.jobs
      .list({ isUrgent: true, pageSize: 4 })
      .pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef))
      .subscribe((r) => this.urgent.set(r?.items ?? []));

    this.jobs
      .list({ sortBy: 'applicants', pageSize: 4 })
      .pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef))
      .subscribe((r) => this.popular.set(r?.items ?? []));

    if (this.showActivity) {
      this.profile
        .analytics()
        .pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef))
        .subscribe((a) => this.activity.set(a));
    }
  }
}
