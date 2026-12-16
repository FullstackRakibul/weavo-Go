/**
 * ══════════════════════════════════════════════════════════════════
 * APP ROUTES
 *
 * Feature routes are generated from the static MODULES array and
 * the MODULE_IMPORT_MAP that lives inside ModuleRegistryService.
 *
 * We use a standalone helper here (not the service instance) because
 * the route array must exist before the injector boots.
 * At runtime, ModuleRegistryService handles all reactive state.
 * ══════════════════════════════════════════════════════════════════
 */
import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';
import { LoginComponent } from './pages/login/login.component';
import { AuthGuard } from './core/auth/guards/auth.guard';
import { loggedInGuard } from './core/auth/guards/logged-in.guard';
import {
  MODULES, DEFAULT_QUICK_ACTIONS, ALL_AVAILABLE_ACTIONS,
} from './shared/components/sidebar/sidebar.constants';

// ── Static Import Map ───────────────────────────────────────────
// Mirrors the map inside ModuleRegistryService, kept here because
// the Router config is evaluated before the DI tree is ready.
const MODULE_IMPORT_MAP: Record<string, () => Promise<unknown>> = {
  hcm: () => import('./features/hcm/hcm.routes'),
  merchandising: () => import('./features/merchandising/merchandising.routes'),
  administration: () => import('./features/administration/administration.routes'),
  projects: () => import('./features/projects/projects.routes'),
  mail_console: () => import('./features/mail-console/mail-console.routes'),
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
      .then((m: unknown) => {
        const mod = m as Record<string, unknown>;
        const routeKey = `${moduleId.toUpperCase()}_ROUTES`;
        if (mod[routeKey]) return mod[routeKey] as Routes;
        if (mod['default']) return mod['default'] as Routes;

        const fallbackKey = Object.keys(mod).find(
          key => Array.isArray(mod[key]) && (mod[key] as unknown[]).length > 0
        );
        if (fallbackKey) {
          console.warn(`[Router] Using fallback export '${fallbackKey}' for module: ${moduleId}`);
          return mod[fallbackKey] as Routes;
        }

        console.warn(`[Router] No routes found for module: ${moduleId}`);
        return [] as Routes;
      })
      .catch((error: unknown) => {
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

// ── Quick Access shortcuts without a page yet ───────────────────
// They open the "Under Development" placeholder instead of falling
// through to ':moduleId' (Module Not Found).
const quickActionPlaceholderRoutes: Routes = [...DEFAULT_QUICK_ACTIONS, ...ALL_AVAILABLE_ACTIONS]
  .filter(action => action.underDevelopment)
  .map(action => ({
    path: action.path.replace(/^\/+/, ''),
    loadComponent: () =>
      import('./pages/module-placeholder/module-placeholder.component').then(
        c => c.ModulePlaceholderComponent
      ),
    data: { moduleId: action.id, title: action.label },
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
      // Feature routes generated from the module registry
      ...featureRoutes,
      // Old Task Manager address; the page lives in the Projects module.
      { path: 'todo', pathMatch: 'full', redirectTo: 'projects/task-manager' },
      // Quick Access "FTP Clients" — file server browser/uploader (not a sidebar module)
      {
        path: 'ftp-clients',
        loadComponent: () =>
          import('./features/ftp-clients/pages/ftp-clients-page.component').then(
            m => m.FtpClientsPageComponent
          ),
        data: { title: 'FTP Clients' },
      },
      // Mail Console is now the `mail_console` module. These keep old links and
      // tabs persisted under /mail-console working.
      { path: 'mail-console', pathMatch: 'full', redirectTo: 'mail_console' },
      { path: 'mail-console/:page', redirectTo: 'mail_console/:page' },
      ...quickActionPlaceholderRoutes,
      // Catch unknown module paths
      {
        path: ':moduleId',
        loadComponent: () =>
          import('./pages/module-not-found/module-not-found.component').then(
            m => m.ModuleNotFoundComponent
          ),
        data: { title: 'Module Not Found' },
      },
      // Global wildcard 404
      {
        path: '**',
        loadComponent: () =>
          import('./pages/not-found/not-found.component').then(
            m => m.NotFoundComponent
          ),
      },
    ],
  },
];
