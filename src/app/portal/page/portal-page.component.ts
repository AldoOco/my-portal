import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { PORTAL_MENU, PortalSection, PortalSubItem } from '../portal-menu';

@Component({
  selector: 'app-portal-page',
  standalone: true,
  templateUrl: './portal-page.component.html',
  styleUrls: ['./portal-page.component.css']
})
export class PortalPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  section?: PortalSection;
  item?: PortalSubItem;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.section = PORTAL_MENU.find(s => s.id === params.get('section'));
      this.item = this.section?.children.find(
        child => child.id === params.get('item')
      );

      if (!this.section || !this.item) {
        this.router.navigateByUrl('/portal');
      }
    });
  }
}