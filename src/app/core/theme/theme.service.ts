import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { STORAGE_KEYS } from '../constants/app.constants';
import { safeStorage } from '../utils/safe-storage';

export type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);

  /** Saved choice, otherwise the OS preference. */
  readonly theme = signal<ThemeMode>(this.resolveInitial());

  constructor() {
    effect(() => {
      this.doc.documentElement.setAttribute('data-theme', this.theme());
    });
  }

  set(mode: ThemeMode): void {
    this.theme.set(mode);
    safeStorage.set(STORAGE_KEYS.theme, mode);
  }

  toggle(): void {
    this.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private resolveInitial(): ThemeMode {
    const saved = safeStorage.get(STORAGE_KEYS.theme);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    const prefersDark = this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
}
