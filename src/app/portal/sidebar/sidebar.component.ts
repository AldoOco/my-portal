import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortalSection, PortalUser, sectionLink } from '../portal-menu';
import { PortalThemeService } from '../portal-theme.service';
import { matchesQuery } from '../portal-search';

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
  @Input() loadingUser = false;

  @Output() toggleCollapsed = new EventEmitter<void>();
  @Output() expandRequested = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  query = '';

  private readonly shortDate = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });

  private readonly fullDate = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'full',
    timeStyle: 'short'
  });

  get lastLoginText(): string {
    return this.user.lastLogin
      ? this.shortDate.format(this.user.lastLogin)
      : 'Sin registro';
  }

  get lastLoginTitle(): string {
    return this.user.lastLogin
      ? `Último acceso: ${this.fullDate.format(this.user.lastLogin)}`
      : 'Sin registro de acceso';
  }

  get filteredSections(): PortalSection[] {
    // const q = this.query.trim().toLowerCase();

    // if (!q) {
    //   return this.sections;
    // }

    return this.sections.filter(
      section =>
        //section.label.toLowerCase().includes(q) ||
        //section.children.some(child => child.label.toLowerCase().includes(q))
        matchesQuery(section.label, this.query) ||
        section.children.some(child => matchesQuery(child.label, this.query))
    );
  }

  onSearch(event: Event): void {
    this.query = (event.target as HTMLInputElement).value;
  }
}