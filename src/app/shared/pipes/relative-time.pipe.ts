import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';

/** "3 days ago" / "3 დღის წინ" in the active language. */
@Pipe({ name: 'relativeTime', pure: false })
export class RelativeTimePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(value: string | null | undefined): string {
    if (!value) return '';
    const then = Date.parse(value);
    if (Number.isNaN(then)) return '';

    const rtf = new Intl.RelativeTimeFormat(this.language.lang(), { numeric: 'auto' });
    const seconds = Math.round((then - Date.now()) / 1000);
    const abs = Math.abs(seconds);

    if (abs < 60) return rtf.format(seconds, 'second');
    if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
    if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
    if (abs < 2_592_000) return rtf.format(Math.round(seconds / 86_400), 'day');
    if (abs < 31_536_000) return rtf.format(Math.round(seconds / 2_592_000), 'month');
    return rtf.format(Math.round(seconds / 31_536_000), 'year');
  }
}
