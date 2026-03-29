import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';
import { TabContentComponent } from './shared/components/tab-bar/tab-content.component';
import { LoginComponent } from './pages/login/login.component';
import { AuthGuard } from './core/auth/guards/auth.guard';
import { loggedInGuard } from './core/auth/guards/logged-in.guard';
import { MODULES } from './shared/components/sidebar/sidebar.constants';

// ── Dynamic Dynamic Feature Route Generation ───────────────────
/**
 * Generates route definitions for all features defined in MODULES.
 * Each feature is expected to have a `<moduleId>.routes.ts` file
 * exporting a constant `<MODULEID>_ROUTES`.
 */
const featureRoutes: Routes = MODULES.map(mod => ({
  path: mod.id,
  loadChildren: () => import(`./features/${mod.id}/${mod.id}.routes`)
    .then(m => m[`${mod.id.toUpperCase()}_ROUTES`]),
  data: { moduleId: mod.id }
}));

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
          ...featureRoutes
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' }, // fallback route
];