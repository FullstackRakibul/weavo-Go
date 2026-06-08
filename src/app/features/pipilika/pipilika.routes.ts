import { Routes } from '@angular/router';
import { PipilikaComponent } from './pipilika.component';

export const PIPILIKA_ROUTES: Routes = [
  {
    path: '',
    component: PipilikaComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then(m => m.PipilikaDashboardComponent),
      },
      {
        path: 'attendance',
        loadComponent: () =>
          import('./pages/attendance/attendance.component').then(m => m.PipilikaAttendanceComponent),
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./pages/history/history.component').then(m => m.PipilikaHistoryComponent),
      },
      {
        path: 'leave',
        loadComponent: () =>
          import('./pages/leave/leave.component').then(m => m.PipilikaLeaveComponent),
      },
      {
        path: 'admin',
        loadComponent: () =>
          import('./pages/admin/admin.component').then(m => m.PipilikaAdminComponent),
      },
    ],
  },
];
