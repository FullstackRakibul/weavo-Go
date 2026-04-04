import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';
import { LoginComponent } from './pages/login/login.component';
import { AuthGuard } from './core/auth/guards/auth.guard';
import { loggedInGuard } from './core/auth/guards/logged-in.guard';
import { MODULES } from './shared/components/sidebar/sidebar.constants';

// ── Static Import Map ───────────────────────────────────────────
// Each implemented module MUST have a static import() entry here
// so the bundler can resolve it at build time.
const MODULE_IMPORT_MAP: Record<string, () => Promise<any>> = {
  hcm: () => import('./features/hcm/hcm.routes'),
  merchandising: () => import('./features/merchandising/merchandising.routes'),
  administration: () => import('./features/administration/administration.routes'),
};

// ── Safe Module Loader ──────────────────────────────────────────
function loadModuleRoutes(moduleId: string): () => Promise<Routes> {
  const importFn = MODULE_IMPORT_MAP[moduleId];

  // Module has no route file yet → show placeholder immediately
  if (!importFn) {
    return () => Promise.resolve([
      {
        path: '',
        loadComponent: () =>
          import('./pages/module-placeholder/module-placeholder.component').then(
            c => c.ModulePlaceholderComponent
          ),
        data: { moduleId, title: moduleId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }
      }
    ] as Routes);
  }

  // Module exists → try to load with fallback on error
  return () =>
    importFn()
      .then(m => {
        const routeKey = `${moduleId.toUpperCase()}_ROUTES`;
        if (m[routeKey]) return m[routeKey];
        if (m.default) return m.default;

        const fallbackKey = Object.keys(m).find(
          key => Array.isArray(m[key]) && m[key].length > 0
        );
        if (fallbackKey) {
          console.warn(`[Router] Using fallback export '${fallbackKey}' for module: ${moduleId}`);
          return m[fallbackKey];
        }

        console.warn(`[Router] No routes found for module: ${moduleId}`);
        return [];
      })
      .catch(error => {
        console.error(`[Router] Failed to load module '${moduleId}':`, error);
        return [
          {
            path: '',
            loadComponent: () =>
              import('./pages/module-placeholder/module-placeholder.component').then(
                c => c.ModulePlaceholderComponent
              ),
            data: { moduleId, title: moduleId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }
          }
        ] as Routes;
      });
}

// ── Feature Route Generation ────────────────────────────────────
const featureRoutes: Routes = MODULES.map(mod => ({
  path: mod.id,
  loadChildren: loadModuleRoutes(mod.id),
  data: { moduleId: mod.id }
}));



export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [loggedInGuard],
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      // Home route (rendered inside TabContentComponent)
      {
        path: '',
        loadComponent: () =>
          import('./pages/home/home').then(m => m.HomeComponent),
      },
      // Feature routes (rendered inside TabContentComponent)
      ...featureRoutes,
      // Catch unknown module paths
      {
        path: ':moduleId',
        loadComponent: () =>
          import('./pages/module-not-found/module-not-found.component').then(
            m => m.ModuleNotFoundComponent
          ),
        data: { title: 'Module Not Found' }
      },
      // Global wildcard 404
      {
        path: '**',
        loadComponent: () =>
          import('./pages/not-found/not-found.component').then(
            m => m.NotFoundComponent
          ),
      }
    ],
  },
];