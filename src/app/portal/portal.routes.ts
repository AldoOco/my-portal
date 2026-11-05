import { Routes } from '@angular/router';

import { PortalPageComponent } from './page/portal-page.component';
import { PORTAL_MENU } from './portal-menu';
import { PortalComponent } from './portal.component';

const first = PORTAL_MENU[0];

export const PORTAL_ROUTES: Routes = [
  {
    path: '',
    component: PortalComponent,
    children: [
      {
        path: '',
        redirectTo: `${first.id}/${first.children[0].id}`,
        pathMatch: 'full'
      },
      { path: ':section/:item', component: PortalPageComponent },
      { path: '**', redirectTo: '' }
    ]
  }
];