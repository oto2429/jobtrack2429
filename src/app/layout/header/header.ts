import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../core/auth/auth.service';
import { LanguageService } from '../../core/i18n/language.service';
import { ThemeService } from '../../core/theme/theme.service';

interface NavItem {
  path: string;
  labelKey: string;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenus()',
  },
})
export class Header {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly language = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly menuOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  /** Guest: 4 tabs. User: 5 tabs. Admin: Find Work, Admin, Profile. */
  protected readonly navItems = computed<NavItem[]>(() => {
    const find: NavItem = { path: '/', labelKey: 'nav.findWork' };
    const profile: NavItem = { path: '/profile', labelKey: 'nav.profile' };
    if (this.auth.isAdmin()) {
      return [find, { path: '/admin', labelKey: 'nav.admin' }, profile];
    }
    const tabs: NavItem[] = [
      find,
      { path: '/saved', labelKey: 'nav.saved' },
      { path: '/applications', labelKey: 'nav.applications' },
      { path: '/my-jobs', labelKey: 'nav.myJobs' },
    ];
    return this.auth.isLoggedIn() ? [...tabs, profile] : tabs;
  });

  protected readonly initials = computed(() => {
    const u = this.auth.user();
    if (!u) return '';
    return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
  });

  protected toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  protected toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen.update((v) => !v);
  }

  protected closeMenus(): void {
    this.menuOpen.set(false);
    this.userMenuOpen.set(false);
  }

  protected postJob(): void {
    this.closeMenus();
    if (this.auth.hasValidSession()) {
      void this.router.navigateByUrl('/my-jobs/new');
    } else {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/my-jobs/new', reason: 'action' } });
    }
  }

  protected logout(): void {
    this.closeMenus();
    this.auth.logout();
  }

  protected onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.closeMenus();
    }
  }
}
