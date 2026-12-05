export interface PortalSubItem {
  id: string;
  label: string;
}

export interface PortalSection {
  id: string;
  label: string;
  icon: string; // clase de Boxicons, por ejemplo 'bx-home-alt'
  children: PortalSubItem[];
}

// export interface PortalUser {
//   name: string;
//   role: string;
//   avatar: string;
// }

// Temporal: sustituir por los datos reales del usuario que devuelva el backend
export interface PortalUser {
  name: string;
  lastLogin: Date | null;
  avatar: string;
}

export const PORTAL_AVATAR = 'assets/images/logo.png';

export const PORTAL_MENU: PortalSection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'bx-home-alt',
    children: [
      { id: 'resumen', label: 'Resumen' },
      { id: 'actividad', label: 'Actividad' },
      { id: 'metricas', label: 'Métricas' }
    ]
  },
  {
    id: 'revenue',
    label: 'Revenue',
    icon: 'bx-bar-chart-alt-2',
    children: [
      { id: 'ingresos', label: 'Ingresos' },
      { id: 'gastos', label: 'Gastos' },
      { id: 'reportes', label: 'Reportes' }
    ]
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'bx-bell',
    children: [
      { id: 'todas', label: 'Todas' },
      { id: 'sin-leer', label: 'Sin leer' },
      { id: 'archivadas', label: 'Archivadas' }
    ]
  },
  {
    id: 'settings',
    label: 'Configuración',
    icon: 'bx-cog',
    children: [
      { id: 'perfil', label: 'Perfil' },
      { id: 'cuenta', label: 'Cuenta' },
      { id: 'seguridad', label: 'Seguridad' }
    ]
  }
];

/** Enlace de una sección: lleva a su primera subopción. */
export function sectionLink(section: PortalSection): string[] {
  const first = section.children[0];

  return first ? ['/portal', section.id, first.id] : ['/portal'];
}