import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';
import { TabContentComponent } from './shared/components/tab-bar/tab-content.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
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
        ]
      }
    ],
  },
];
