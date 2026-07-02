import { Routes } from '@angular/router';
import { HcmComponent } from './hcm.component';

export const HCM_ROUTES: Routes = [
  {
    path: '',
    component: HcmComponent,
    children: [
      {
        path: '',
        redirectTo: 'overview',
        pathMatch: 'full'
      },
      {
        path: 'overview',
        loadComponent: () => import('./hcm-demo.component').then(m => m.HcmDemoComponent)
      },
      {
        path: 'employees',
        loadComponent: () => import('./pages/employees/employees.component').then(m => m.EmployeesComponent)
      },
      {
        path: 'attendance',
        loadComponent: () => import('./pages/attendance/attendance.component').then(m => m.AttendanceComponent)
      },
      {
        path: 'leaves',
        loadComponent: () => import('./pages/leave/leave.component').then(m => m.LeaveComponent)
      },
      {
        path: 'payroll',
        loadComponent: () => import('./pages/payroll/payroll.component').then(m => m.PayrollPageComponent)
      },
      {
        path: 'performance',
        loadComponent: () => import('./pages/performance/performance.component').then(m => m.PerformanceComponent)
      }
    ]
  }
];
