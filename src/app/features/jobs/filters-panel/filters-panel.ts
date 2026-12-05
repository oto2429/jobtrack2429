import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { Subject, debounceTime } from 'rxjs';

import { CITY_SUGGESTIONS } from '../../../core/constants/app.constants';
import {
  EXPERIENCE_LEVELS,
  ExperienceLevel,
  FilterCounts,
  JOB_CATEGORIES,
  JOB_TYPES,
  JobCategory,
  JobFilters,
  JobType,
  SORT_OPTIONS,
  SortBy,
  WORK_MODES,
  WorkMode,
} from '../../../core/models';
import { activeFilterCount } from '../job-filters';

const SLIDER_MAX = 20_000;

function toNumber(text: string): number | undefined {
  if (text.trim() === '') return undefined;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function toggled<T>(list: readonly T[] | undefined, value: T): T[] | undefined {
  const current = list ?? [];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  return next.length ? next : undefined;
}

/** Presentational filter panel: it only reads the filters and emits patches. The page owns the URL. */
@Component({
  selector: 'app-filters-panel',
  imports: [TranslatePipe],
  templateUrl: './filters-panel.html',
  styleUrl: './filters-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltersPanel {
  readonly filters = input.required<JobFilters>();
  readonly counts = input<FilterCounts | null>(null);

  readonly patch = output<Partial<JobFilters>>();
  readonly cleared = output<void>();

  protected readonly jobTypes = JOB_TYPES;
  protected readonly experienceLevels = EXPERIENCE_LEVELS;
  protected readonly workModes = WORK_MODES;
  protected readonly categories = JOB_CATEGORIES;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly cities = CITY_SUGGESTIONS;
  protected readonly sliderMax = SLIDER_MAX;

  protected readonly hasActive = computed(() => activeFilterCount(this.filters()) > 0);

  // Text boxes keep what the user types; they resync only when the URL value itself changes.
  private readonly urlMin = computed(() => this.filters().salaryMin);
  private readonly urlMax = computed(() => this.filters().salaryMax);
  private readonly urlCity = computed(() => this.filters().city ?? '');
  protected readonly minText = linkedSignal(() => this.urlMin()?.toString() ?? '');
  protected readonly maxText = linkedSignal(() => this.urlMax()?.toString() ?? '');
  protected readonly cityText = linkedSignal(() => this.urlCity());

  protected readonly minSlider = computed(() => Math.min(toNumber(this.minText()) ?? 0, SLIDER_MAX));
  protected readonly maxSlider = computed(() => Math.min(toNumber(this.maxText()) ?? SLIDER_MAX, SLIDER_MAX));

  private readonly salaryChanged$ = new Subject<void>();
  private readonly cityChanged$ = new Subject<void>();

  constructor() {
    this.salaryChanged$.pipe(debounceTime(500), takeUntilDestroyed()).subscribe(() => {
      let min = toNumber(this.minText());
      let max = toNumber(this.maxText());
      if (min !== undefined && max !== undefined && min > max) {
        [min, max] = [max, min];
      }
      if (min !== this.filters().salaryMin || max !== this.filters().salaryMax) {
        this.patch.emit({ salaryMin: min, salaryMax: max });
      }
    });

    this.cityChanged$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => {
      const city = this.cityText().trim() || undefined;
      if (city !== this.filters().city) {
        this.patch.emit({ city });
      }
    });
  }

  // ---- salary
  protected onMin(event: Event): void {
    this.minText.set((event.target as HTMLInputElement).value);
    this.salaryChanged$.next();
  }
  protected onMax(event: Event): void {
    this.maxText.set((event.target as HTMLInputElement).value);
    this.salaryChanged$.next();
  }
  protected onMinSlider(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    this.minText.set(v > 0 ? String(v) : '');
    this.salaryChanged$.next();
  }
  protected onMaxSlider(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    this.maxText.set(v < SLIDER_MAX ? String(v) : '');
    this.salaryChanged$.next();
  }

  // ---- city
  protected onCity(event: Event): void {
    this.cityText.set((event.target as HTMLInputElement).value);
    this.cityChanged$.next();
  }

  // ---- checkboxes and lists
  protected toggleJobType(value: JobType): void {
    this.patch.emit({ jobTypes: toggled(this.filters().jobTypes, value) });
  }
  protected toggleExperience(value: ExperienceLevel): void {
    this.patch.emit({ experienceLevels: toggled(this.filters().experienceLevels, value) });
  }
  protected toggleWorkMode(value: WorkMode): void {
    this.patch.emit({ workModes: toggled(this.filters().workModes, value) });
  }
  protected pickCategory(value: JobCategory): void {
    this.patch.emit({ category: this.filters().category === value ? undefined : value });
  }
  protected onUrgent(event: Event): void {
    this.patch.emit({ isUrgent: (event.target as HTMLInputElement).checked ? true : undefined });
  }
  protected onSort(event: Event): void {
    this.patch.emit({ sortBy: (event.target as HTMLSelectElement).value as SortBy });
  }
}
