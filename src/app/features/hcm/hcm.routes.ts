import { Routes } from '@angular/router';
import { HcmComponent } from './hcm.component';

export const HCM_ROUTES: Routes = [
  {
    path: '',
    component: HcmComponent,
    children: [
      {
        path: '',
        redirectTo: 'employees',
        pathMatch: 'full'
      },
      {
        path: 'employees',
        loadComponent: () => import('./pages/employees/employees.component').then(m => m.EmployeesComponent)
      }
    ]
  }
];
