/**
 * ══════════════════════════════════════════════════════════════════
 * ADMINISTRATION — ROUTES
 *
 * Each page is lazy-loaded independently. If a page folder is
 * removed, only its route import breaks — nothing else is affected.
 * ══════════════════════════════════════════════════════════════════
 */
import { Routes } from '@angular/router';
import { AdministrationComponent } from './administration.component';

export const ADMINISTRATION_ROUTES: Routes = [
  {
    path: '',
    component: AdministrationComponent,
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview-stats',
        loadComponent: () =>
          import('./pages/overview/admin-overview.component').then(m => m.AdminOverviewComponent)
      },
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
        path: 'status',
        loadComponent: () =>
          import('./pages/system-status/system-status.component').then(m => m.SystemStatusComponent)
      },
      {
        path: 'company-business-unit',
        loadComponent: () =>
          import('./pages/businessUnit/company-business-unit.component').then(
            (m) => m.CompanyBusinessUnitComponent
          ),
      },
    ]
  }
];
