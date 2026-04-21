import { Routes } from '@angular/router';
import { AdministrationComponent } from './administration.component';

export const ADMINISTRATION_ROUTES: Routes = [
  {
    path: '',
    component: AdministrationComponent,
    children: [
      { path: '', redirectTo: 'user-mgmt', pathMatch: 'full' },
      {
        path: 'user-mgmt',
        loadComponent: () =>
          import('./pages/users/users.component').then(m => m.UsersComponent)
      },
      {
        path: 'role-perms',
        loadComponent: () =>
          import('./pages/roles/roles.component').then(m => m.RolesComponent)
      },
      {
        path: 'audit-logs',
        loadComponent: () =>
          import('./pages/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent)
      },
      {
        path: 'sessions',
        loadComponent: () =>
          import('./pages/active-sessions/active-sessions.component').then(m => m.ActiveSessionsComponent)
      },
      {
        path: 'overview-system-status',
        loadComponent: () =>
          import('./pages/system-status/system-status.component').then(m => m.SystemStatusComponent)
      }
    ]
  }
];