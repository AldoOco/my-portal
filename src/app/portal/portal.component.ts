import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { PortalSidebarComponent } from './sidebar/sidebar.component';
import { PortalSubnavComponent } from './subnav/subnav.component';
import {
  PORTAL_MENU,  
  PortalSection
} from './portal-menu';
import { PortalThemeService } from './portal-theme.service';
import { PortalUserService } from './portal-user.service';

const MOBILE_BREAKPOINT_PX = 790;

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [RouterOutlet, PortalSidebarComponent, PortalSubnavComponent],
  templateUrl: './portal.component.html',
  styleUrls: ['./portal.component.css']
})
export class PortalComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly theme = inject(PortalThemeService);
  readonly menu = PORTAL_MENU;
  //readonly user = PORTAL_USER;
  readonly userService = inject(PortalUserService);

  section: PortalSection = PORTAL_MENU[0];
  itemId = '';
  collapsed = false;

  constructor() {
    this.syncFromUrl();

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.syncFromUrl());
  }

  ngOnInit(): void {
    this.theme.attachBody();

    if (this.isBrowser) {
      this.collapsed = window.innerWidth < MOBILE_BREAKPOINT_PX;
      this.userService.load();
    }
  }

  toggleSidebar(): void {
    this.collapsed = !this.collapsed;
  }

  expandSidebar(): void {
    this.collapsed = false;
  }

  // logout(): void {
  //   this.auth.logout();
  //   this.userService.clear();
  //   this.router.navigateByUrl('/login');
  // }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.router.navigateByUrl('/login');
    });
  }

  ngOnDestroy(): void {
    this.theme.detachBody();
    this.userService.clear();
  }

  private syncFromUrl(): void {
    // /portal/<sección>/<subopción>
    const [, , sectionId, itemId] = this.router.url
      .split(/[?#]/)[0]
      .split('/');

    const section = this.menu.find(s => s.id === sectionId);

    if (section) {
      this.section = section;
      this.itemId = itemId ?? '';
    }
  }
}