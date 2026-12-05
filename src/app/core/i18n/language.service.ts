import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { DEFAULT_LANG, Lang, STORAGE_KEYS, SUPPORTED_LANGS } from '../constants/app.constants';
import { safeStorage } from '../utils/safe-storage';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly doc = inject(DOCUMENT);

  readonly supported = SUPPORTED_LANGS;
  /** Active language. It is also the locale id for DatePipe ('ka' | 'en'). */
  readonly lang = signal<Lang>(this.readSaved());

  constructor() {
    effect(() => {
      this.doc.documentElement.lang = this.lang();
    });
  }

  /** Called once at app start: loads the saved language before the first render. */
  init(): Promise<void> {
    return firstValueFrom(this.translate.use(this.lang()))
      .then(() => undefined)
      .catch((err) => console.error('[i18n] could not load translations', err));
  }

  use(lang: Lang): void {
    if (lang === this.lang()) {
      return;
    }
    this.lang.set(lang);
    safeStorage.set(STORAGE_KEYS.lang, lang);
    this.translate.use(lang).subscribe();
  }

  private readSaved(): Lang {
    const saved = safeStorage.get(STORAGE_KEYS.lang);
    return SUPPORTED_LANGS.find((l) => l === saved) ?? DEFAULT_LANG;
  }
}
