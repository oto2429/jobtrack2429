import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { EMPTY, catchError, of, switchMap } from 'rxjs';

import { ApiErrorService } from '../../../core/api/api-error.service';
import { toApiFailure } from '../../../core/api/api-error.util';
import { JobsApiService } from '../../../core/api/jobs-api.service';
import { SavedApiService } from '../../../core/api/saved-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { JobDetails, JobListItem } from '../../../core/models';
import { ConfirmService } from '../../../core/ui/confirm.service';
import { ToastService } from '../../../core/ui/toast.service';
import { formatSalary, yearsRange } from '../../../core/utils/format';
import { CompanyAvatar } from '../../../shared/components/company-avatar/company-avatar';
import { JobCard } from '../../../shared/components/job-card/job-card';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { ApplyDialog } from '../apply-dialog/apply-dialog';

type Status = 'loading' | 'ready' | 'notFound' | 'error';
type View = 'admin' | 'owner' | 'guest' | 'applied' | 'apply';

/**
 * One page for every job. The id comes from the route and the page ALWAYS loads from the API,
 * so refresh, copied links and bookmarks work. Navigating job -> similar job reloads it.
 */
@Component({
  selector: 'app-job-details',
  imports: [RouterLink, DatePipe, TranslatePipe, RelativeTimePipe, CompanyAvatar, JobCard, ApplyDialog],
  templateUrl: './job-details.html',
  styleUrl: './job-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetailsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(JobsApiService);
  private readonly savedApi = inject(SavedApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly errors = inject(ApiErrorService);
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);
  protected readonly language = inject(LanguageService);

  /** Route params, bound by withComponentInputBinding. The slug is cosmetic and ignored. */
  readonly id = input.required<string>();
  readonly slug = input<string>();

  private readonly jobId = computed(() => {
    const n = Number(this.id());
    return Number.isInteger(n) && n > 0 ? n : null;
  });

  protected readonly status = signal<Status>('loading');
  protected readonly job = signal<JobDetails | null>(null);
  protected readonly similar = signal<JobListItem[]>([]);
  protected readonly saved = signal(false);
  protected readonly applyOpen = signal(false);
  private readonly reload = signal(0);

  protected readonly salary = computed(() => {
    const j = this.job();
    return j ? formatSalary(j.salaryMin, j.salaryMax, j.currency) : null;
  });
  protected readonly years = computed(() => {
    const j = this.job();
    return j ? yearsRange(j.minYears, j.maxYears) : null;
  });

  /** Which buttons to show. */
  protected readonly view = computed<View | null>(() => {
    const j = this.job();
    if (!j) return null;
    if (this.auth.isAdmin()) return 'admin';
    if (j.isOwner) return 'owner';
    if (!this.auth.isLoggedIn()) return 'guest';
    return j.hasApplied ? 'applied' : 'apply';
  });

  constructor() {
    // Reload whenever the id changes (job -> similar job), or on retry
    toObservable(computed(() => ({ id: this.jobId(), reload: this.reload() })))
      .pipe(
        switchMap(({ id }) => {
          this.status.set('loading');
          this.job.set(null);
          this.applyOpen.set(false);
          if (id === null) {
            this.status.set('notFound');
            return EMPTY;
          }
          return this.api.byId(id).pipe(
            catchError((err: unknown) => {
              const failure = toApiFailure(err);
              this.status.set(failure.code === 'JOB_NOT_FOUND' || failure.status === 404 ? 'notFound' : 'error');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((job) => {
        this.job.set(job);
        this.saved.set(job.isSaved);
        this.status.set('ready');
        this.resumeAction(job);
      });

    // Similar jobs (public endpoint)
    toObservable(this.jobId)
      .pipe(
        switchMap((id) => {
          this.similar.set([]);
          if (id === null) return EMPTY;
          return this.api.suggested(id, 4).pipe(catchError(() => of([] as JobListItem[])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((list) => this.similar.set(list));

    // Browser tab title: "<job title> | JobTrack"
    effect(() => {
      this.language.lang(); // re-run when the language changes
      const j = this.job();
      const st = this.status();
      if (j) {
        this.title.setTitle(`${j.title} | JobTrack`);
      } else if (st === 'notFound') {
        this.title.setTitle(`${this.translate.instant('details.notFoundTitle') as string} | JobTrack`);
      } else {
        this.title.setTitle('JobTrack');
      }
    });
    this.destroyRef.onDestroy(() => this.title.setTitle('JobTrack'));
  }

  protected retry(): void {
    this.reload.update((n) => n + 1);
  }

  // ---- actions
  protected apply(): void {
    const job = this.job();
    if (!job) return;
    if (!this.auth.hasValidSession()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: `${this.pathOnly()}?apply=1`, reason: 'action' },
      });
      return;
    }
    this.applyOpen.set(true);
  }

  protected onApplied(): void {
    this.job.update((j) => (j ? { ...j, hasApplied: true, applicantsCount: j.applicantsCount + 1 } : j));
  }

  protected toggleSave(): void {
    const job = this.job();
    if (!job) return;
    if (!this.auth.hasValidSession()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: `${this.pathOnly()}?save=1`, reason: 'action' },
      });
      return;
    }
    const next = !this.saved();
    this.saved.set(next); // optimistic
    const call = next ? this.savedApi.save(job.id) : this.savedApi.remove(job.id);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.toast.showKey('success', next ? 'jobs.savedToast' : 'jobs.unsavedToast'),
      error: (err: unknown) => {
        this.saved.set(!next); // roll back
        this.toast.show('error', this.errors.message(toApiFailure(err)));
      },
    });
  }

  /** Owner or Admin. */
  protected async deleteJob(): Promise<void> {
    const job = this.job();
    if (!job) return;
    const ok = await this.confirm.askKeys({
      titleKey: 'jobs.deleteTitle',
      messageKey: 'jobs.deleteText',
      params: { title: job.title },
    });
    if (!ok) return;
    this.api
      .remove(job.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.showKey('success', 'jobs.deletedToast');
          void this.router.navigateByUrl(this.auth.isAdmin() ? '/' : '/my-jobs');
        },
        error: (err: unknown) => this.toast.show('error', this.errors.message(toApiFailure(err))),
      });
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(window.location.href);
      this.toast.showKey('success', 'details.linkCopied');
    } catch {
      this.toast.showKey('error', 'errors.UNKNOWN');
    }
  }

  // ---- internals
  private pathOnly(): string {
    return this.router.url.split('?')[0] ?? '/';
  }

  /** After login the URL carries ?apply=1 or ?save=1: finish that action once, then clean the URL. */
  private resumeAction(job: JobDetails): void {
    const q = this.route.snapshot.queryParamMap;
    const wantsApply = q.get('apply') === '1';
    const wantsSave = q.get('save') === '1';
    if (!wantsApply && !wantsSave) return;

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { apply: null, save: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });

    if (!this.auth.hasValidSession() || this.auth.isAdmin()) return;

    if (wantsSave && !job.isSaved) {
      this.saved.set(true);
      this.savedApi
        .save(job.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.toast.showKey('success', 'jobs.savedToast'),
          error: (err: unknown) => {
            this.saved.set(false);
            this.toast.show('error', this.errors.message(toApiFailure(err)));
          },
        });
    }
    if (wantsApply && !job.isOwner && !job.hasApplied && job.status === 'Active') {
      this.applyOpen.set(true);
    }
  }
}
