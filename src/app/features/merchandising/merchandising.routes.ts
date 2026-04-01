import { Routes } from '@angular/router';




export const MERCHANDISING_ROUTES: Routes = [
    {
        path: '',
        component: MerchandisingComponent,
        children: [
            {
                path: '',
                redirectTo: 'overview',
                pathMatch: 'full'
            },
            {
                path: 'overview',
                loadComponent: () => import('./merchandising-demo.component').then(m => m.MerchandisingDemoComponent)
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
                path: 'leave',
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