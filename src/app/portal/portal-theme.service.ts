import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

const THEME_KEY = 'portal-theme';

@Injectable({ providedIn: 'root' })
export class PortalThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private attached = false;

  readonly dark = signal(true);

  constructor() {
    if (this.isBrowser && localStorage.getItem(THEME_KEY) === 'light') {
      this.dark.set(false);
    }
  }

  toggle(): void {
    this.set(!this.dark());
  }

  set(value: boolean): void {
    this.dark.set(value);

    if (this.isBrowser) {
      localStorage.setItem(THEME_KEY, value ? 'dark' : 'light');
    }

    this.applyToBody();
  }

  attachBody(): void {
    this.attached = true;
    this.applyToBody();
  }

  detachBody(): void {
    this.attached = false;

    if (this.isBrowser) {
      this.document.body.classList.remove('portal-dark', 'portal-light');
    }
  }

  private applyToBody(): void {
    if (!this.isBrowser || !this.attached) {
      return;
    }

    const body = this.document.body;

    body.classList.toggle('portal-dark', this.dark());
    body.classList.toggle('portal-light', !this.dark());
  }
}