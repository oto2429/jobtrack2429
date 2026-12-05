import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PAGE_SIZES } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-pagination',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalCount() > 0) {
      <nav class="pg" [attr.aria-label]="'pager.label' | translate">
        <div class="pg__pages">
          <button type="button" class="btn btn--outline btn--sm" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">
            {{ 'common.prev' | translate }}
          </button>
          @for (p of items(); track $index) {
            @if (p === null) {
              <span class="pg__gap" aria-hidden="true">…</span>
            } @else {
              <button
                type="button"
                class="pg__num"
                [class.is-active]="p === page()"
                [attr.aria-current]="p === page() ? 'page' : null"
                [attr.aria-label]="'pager.page' | translate: { n: p }"
                (click)="pageChange.emit(p)"
              >
                {{ p }}
              </button>
            }
          }
          <button type="button" class="btn btn--outline btn--sm" [disabled]="page() >= totalPages()" (click)="pageChange.emit(page() + 1)">
            {{ 'common.next' | translate }}
          </button>
        </div>

        <label class="pg__size">
          <span class="text-muted">{{ 'pager.pageSize' | translate }}</span>
          <select class="select" (change)="onSize($event)">
            @for (s of sizes; track s) {
              <option [value]="s" [selected]="s === pageSize()">{{ s }}</option>
            }
          </select>
        </label>
      </nav>
    }
  `,
  styles: `
    .pg { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
    .pg__pages { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
    .pg__num { min-width: 34px; height: 32px; padding: 0 8px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-text); font-weight: 600; font-size: var(--text-sm); cursor: pointer; }
    .pg__num:hover { background: var(--color-surface-hover); }
    .pg__num.is-active { background: var(--gradient-brand); color: var(--color-text-on-primary); border-color: transparent; }
    .pg__gap { padding: 0 4px; color: var(--color-text-muted); }
    .pg__size { display: flex; align-items: center; gap: 8px; font-size: var(--text-sm); }
    .pg__size .select { width: auto; min-height: 34px; }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalCount = input.required<number>();

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly sizes = PAGE_SIZES;
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize())));

  /** [1, null, 4, 5, 6, null, 20]: null is an ellipsis. */
  protected readonly items = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const result: (number | null)[] = [1];
    const from = Math.max(2, current - 1);
    const to = Math.min(total - 1, current + 1);
    if (from > 2) result.push(null);
    for (let p = from; p <= to; p++) result.push(p);
    if (to < total - 1) result.push(null);
    result.push(total);
    return result;
  });

  protected onSize(event: Event): void {
    this.pageSizeChange.emit(Number((event.target as HTMLSelectElement).value));
  }
}
