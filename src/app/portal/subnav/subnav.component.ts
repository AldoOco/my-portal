import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PortalSection } from '../portal-menu';

@Component({
  selector: 'app-portal-subnav',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './subnav.component.html',
  styleUrls: ['./subnav.component.css']
})
export class PortalSubnavComponent {
  @Input({ required: true }) section!: PortalSection;
  @Input() activeItemId = '';
}