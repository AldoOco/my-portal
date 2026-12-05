import { Component, Input, OnChanges,  SimpleChanges,  inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { PortalSection, PortalSubItem  } from '../portal-menu';
import { matchesQuery } from '../portal-search';

@Component({
  selector: 'app-portal-subnav',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './subnav.component.html',
  styleUrls: ['./subnav.component.css']
})
export class PortalSubnavComponent implements OnChanges{
   private readonly router = inject(Router);

  @Input({ required: true }) section!: PortalSection;
  @Input() activeItemId = '';

  query = '';

  get filteredItems(): PortalSubItem[] {
    return this.section.children.filter(item =>
      matchesQuery(item.label, this.query)
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['section'] && !changes['section'].firstChange) {
      this.query = '';
    }
  }

  onSearch(event: Event): void {
    this.query = (event.target as HTMLInputElement).value;
  }

  openFirst(): void {
    const first = this.filteredItems[0];

    if (first) {
      this.router.navigate(['/portal', this.section.id, first.id]);
    }
  }
}