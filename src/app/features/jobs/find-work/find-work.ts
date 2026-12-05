import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { EMPTY, Subject, catchError, debounceTime, filter, of, switchMap } from 'rxjs';

import { toApiFailure } from '../../../core/api/api-error.util';
import { ApiErrorService } from '../../../core/api/api-error.service';
import { JobsApiService } from '../../../core/api/jobs-api.service';
import { SavedApiService } from '../../../core/api/saved-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { FilterCounts, JobCategory, JobFilters, JobListItem, Paged } from '../../../core/models';
import { ConfirmService } from '../../../core/ui/confirm.service';
import { ToastService } from '../../../core/ui/toast.service';
import { currentUrlWith } from '../../../core/utils/url';
import { JobCard } from '../../../shared/components/job-card/job-card';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { FiltersPanel } from '../filters-panel/filters-panel';
import { activeFilterCount, parseFilters, toQueryParams } from '../job-filters';
import { SidePanel } from '../side-panel/side-panel';

type Status = 'loading' | 'ready' | 'error';

/**
 * Find Work. The URL query is the single source of truth: every filter, the sort and the page
 * live there, so links can be shared and the back button works.
 */
@Component({
  selector: 'app-find-work',
  imports: [TranslatePipe, JobCard, FiltersPanel, SidePanel, Pagination],
  templateUrl: './find-work.html',
  styleUrl: './find-work.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FindWorkPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(JobsApiService);
  private readonly savedApi = inject(SavedApiService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly errors = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly filters = computed(() => parseFilters(this.query()));
  protected readonly activeCount = computed(() => activeFilterCount(this.filters()));

  // Search box: the text follows the URL, typing is debounced into the URL
  private readonly urlSearch = computed(() => this.filters().search ?? '');
  protected readonly searchText = linkedSignal(() => this.urlSearch());
  private readonly search$ = new Subject<string>();

  protected readonly status = signal<Status>('loading');
  protected readonly result = signal<Paged<JobListItem> | null>(null);
  protected readonly counts = signal<FilterCounts | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly isAdmin = this.auth.isAdmin;

  private readonly reload = signal(0);
  /** Jobs saved in this visit that an older list response may not know about yet. */
  private readonly forcedSaved = new Set<number>();

  constructor() {
    // New request on every URL change; switchMap cancels the previous one
    toObservable(computed(() => ({ filters: this.filters(), reload: this.reload() })))
      .pipe(
        switchMap(({ filters }) => {
          this.status.set('loading');
          return this.api.list({ ...filters, sortBy: filters.sortBy ?? 'newest' }).pipe(
            catchError(() => {
              this.status.set('error');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        this.result.set({
          ...res,
          items: res.items.map((j) => (this.forcedSaved.has(j.id) ? { ...j, isSaved: true } : j)),
        });
        this.status.set('ready');
      });

    // Filter counts are loaded once
    this.api
      .filterCounts()
      .pipe(catchError(() => of(null)), takeUntilDestroyed())
      .subscribe((c) => this.counts.set(c));

    // Debounced search (400 ms)
    this.search$
      .pipe(
        debounceTime(400),
        filter((text) => (text.trim() || undefined) !== this.filters().search),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.updateFilters({ search: text.trim() || undefined }));

    this.resumeSaveAfterLogin();
  }

  // ---- filters in the URL
  protected updateFilters(patch: Partial<JobFilters>): void {
    const next: JobFilters = { ...this.filters(), ...patch };
    if (!('page' in patch)) {
      next.page = 1; // any filter change starts from the first page
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toQueryParams(next),
      queryParamsHandling: 'merge',
    });
  }

  protected clearAll(): void {
    const keepSearch = this.filters().search;
    this.updateFilters({
      salaryMin: undefined,
      salaryMax: undefined,
      jobTypes: undefined,
      experienceLevels: undefined,
      workModes: undefined,
      category: undefined,
      city: undefined,
      isUrgent: undefined,
      sortBy: undefined,
      search: keepSearch,
    });
    this.drawerOpen.set(false);
  }

  protected pickCategory(category: JobCategory): void {
    this.updateFilters({ category: this.filters().category === category ? undefined : category });
  }

  // ---- search box
  protected onSearchInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.searchText.set(text);
    this.search$.next(text);
  }

  protected submitSearch(): void {
    this.updateFilters({ search: this.searchText().trim() || undefined });
  }

  protected retry(): void {
    this.reload.update((n) => n + 1);
  }

  // ---- card actions
  protected toggleSave(job: JobListItem): void {
    if (!this.auth.hasValidSession()) {
      // Guests go to login and come back: ?save=<id> resumes the action
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: currentUrlWith(this.router, 'save', job.id), reason: 'action' },
      });
      return;
    }
    const next = !job.isSaved;
    this.setSaved(job.id, next); // optimistic
    const call = next ? this.savedApi.save(job.id) : this.savedApi.remove(job.id);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.toast.showKey('success', next ? 'jobs.savedToast' : 'jobs.unsavedToast'),
      error: (err: unknown) => {
        this.setSaved(job.id, !next); // roll back
        this.toast.show('error', this.errors.message(toApiFailure(err)));
      },
    });
  }

  /** Admin only. */
  protected async deleteJob(job: JobListItem): Promise<void> {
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
          this.retry();
          this.api.filterCounts().pipe(catchError(() => of(null))).subscribe((c) => c && this.counts.set(c));
        },
        error: (err: unknown) => this.toast.show('error', this.errors.message(toApiFailure(err))),
      });
  }

  // ---- internals
  private setSaved(id: number, saved: boolean): void {
    this.result.update((r) =>
      r ? { ...r, items: r.items.map((j) => (j.id === id ? { ...j, isSaved: saved } : j)) } : r,
    );
  }

  /** After login, ?save=<id> in the URL means: save that job now, then clean the URL. */
  private resumeSaveAfterLogin(): void {
    const raw = this.route.snapshot.queryParamMap.get('save');
    if (raw === null) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { save: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0 || !this.auth.hasValidSession() || this.auth.isAdmin()) return;

    this.savedApi
      .save(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.forcedSaved.add(id);
          this.setSaved(id, true);
          this.toast.showKey('success', 'jobs.savedToast');
        },
        error: (err: unknown) => this.toast.show('error', this.errors.message(toApiFailure(err))),
      });
  }
}
