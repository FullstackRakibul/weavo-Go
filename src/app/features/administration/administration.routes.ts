import { Routes } from '@angular/router';
import { AdministrationComponent } from './administration.component';

export const ADMINISTRATION_ROUTES: Routes = [
  {
    path: '',
    component: AdministrationComponent,
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', loadComponent: () => import('./admin-demo.component').then(m => m.AdminDemoComponent) },
      { path: 'users', loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent) },
      { path: 'roles', loadComponent: () => import('./pages/roles/roles.component').then(m => m.RolesComponent) }
    ]
  }
];
