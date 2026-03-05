import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';
import { TabContentComponent } from './shared/components/tab-bar/tab-content.component';
import { LoginComponent } from './pages/login/login.component';
import { AuthGuard } from './core/auth/guards/auth.guard';
import { loggedInGuard } from './core/auth/guards/logged-in.guard';


export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [loggedInGuard], // optional: redirect to home if already logged in
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard], // protect the entire main layout
    children: [
      {
        path: '',
        component: TabContentComponent,
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./pages/home/home').then((m) => m.HomeComponent),
          },
          {
            path: 'hcm',
            loadComponent: () =>
              import('./features/hcm/hcm-demo.component').then((m) => m.HcmDemoComponent),
          },
          {
            path: 'merchandising',
            loadComponent: () =>
              import('./features/merchandising/merchandising-demo.component').then((m) => m.MerchandisingDemoComponent),
          },
          // ... other feature routes
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' }, // fallback route
];