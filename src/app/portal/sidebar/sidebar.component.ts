import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortalSection, PortalUser, sectionLink } from '../portal-menu';
import { PortalThemeService } from '../portal-theme.service';

@Component({
  selector: 'app-portal-sidebar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class PortalSidebarComponent {
  readonly theme = inject(PortalThemeService);
  readonly link = sectionLink;

  @Input({ required: true }) sections: PortalSection[] = [];
  @Input({ required: true }) user!: PortalUser;
  @Input() activeSectionId = '';
  @Input() collapsed = false;

  @Output() toggleCollapsed = new EventEmitter<void>();
  @Output() expandRequested = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  query = '';

  get filteredSections(): PortalSection[] {
    const q = this.query.trim().toLowerCase();

    if (!q) {
      return this.sections;
    }

    return this.sections.filter(
      section =>
        section.label.toLowerCase().includes(q) ||
        section.children.some(child => child.label.toLowerCase().includes(q))
    );
  }

  onSearch(event: Event): void {
    this.query = (event.target as HTMLInputElement).value;
  }
}